import { Output, streamText } from 'ai'
import { z } from 'zod'

import { internal } from '../../_generated/api'
import type { ActionCtx } from '../../_generated/server'
import { type AiProviderSettings, readAiProviderSettings } from '../env'
import { toEstimatedUsageFromCharacters } from './cost'
import type { RunRef } from './progress'
import { toLanguageModel, toProviderOptions } from './provider'
import { type ProviderReason, toProviderFailureReason } from './providerfailure'
import type { RunInputs } from './runinputs'
import type { SuggestionFailure } from './tables'
import { toRunUsage } from './usage'

/**
 * Runs one suggestion against the model (README): streams the answer into
 * the row as it comes, stops when the owner cancels or a rule is broken, and
 * reports how it ended. Nothing here decides what the owner sees; the
 * mutations it calls judge every text.
 */

/** What the model answers: the proposal and why, as Zod-validated JSON. */
const proposalOutputSchema = z.object({
  text: z.string(),
  rationale: z.string(),
})

/** Texts are written to the row at most this often while they stream. */
const PROGRESS_INTERVAL_MS = 250

/** A run that takes longer than this has failed (a timeout, not a hang). */
const RUN_TIMEOUT_MS = 120_000

type RunPlan = Extract<RunInputs, { kind: 'run' }>

function toMessages(plan: RunPlan) {
  if (plan.imageUrl === null) {
    return [{ role: 'user' as const, content: plan.user }]
  }
  return [
    {
      role: 'user' as const,
      content: [
        { type: 'image' as const, image: new URL(plan.imageUrl) },
        { type: 'text' as const, text: plan.user },
      ],
    },
  ]
}

/** What a run that did not finish used: the provider reports nothing for it. */
function toUsageOfUnfinishedRun(plan: RunPlan, writtenText: string) {
  return toEstimatedUsageFromCharacters({
    inputCharacters: plan.system.length + plan.user.length,
    outputCharacters: writtenText.length,
  })
}

async function reportFailure(
  ctx: ActionCtx,
  ref: RunRef,
  failure: SuggestionFailure,
  usage: { inputTokens: number; outputTokens: number },
) {
  await ctx.runMutation(internal.ai.abandonRun, { ...ref, failure, usage })
}

/** What the model has written so far: either field may still be missing. */
interface PartialProposal {
  text?: string | undefined
  rationale?: string | undefined
}

interface StreamedEnd {
  kind: 'stopped' | 'finished'
  writtenText: string
}

/** Follows the stream, writing what comes; stops it when the row says so. */
async function followStream(
  ctx: ActionCtx,
  ref: RunRef,
  partials: AsyncIterable<PartialProposal>,
  controller: AbortController,
): Promise<StreamedEnd> {
  let writtenText = ''
  let lastWriteAt = 0
  for await (const partial of partials) {
    const text = partial.text ?? ''
    const isDue = Date.now() - lastWriteAt >= PROGRESS_INTERVAL_MS
    if (!isDue || text === writtenText) {
      continue
    }
    lastWriteAt = Date.now()
    writtenText = text
    const answer = await ctx.runMutation(internal.ai.saveProgress, {
      ...ref,
      text,
      rationale: partial.rationale ?? '',
    })
    if (answer === 'stop') {
      controller.abort()
      return { kind: 'stopped', writtenText }
    }
  }
  return { kind: 'finished', writtenText }
}

const proposalOutput = Output.object({ schema: proposalOutputSchema })

/** What a run knows of itself while it streams, for how it ends. */
interface RunProgress {
  writtenText: string
  /** The provider's own answer: the stream itself only says "no output". */
  providerReason: ProviderReason | null
}

/** Streams the answer into the row and completes it, or reports why not. */
async function streamProposal(
  ctx: ActionCtx,
  ref: RunRef,
  run: { plan: RunPlan; settings: AiProviderSettings },
  progress: RunProgress,
) {
  const { plan, settings } = run
  const controller = new AbortController()
  const stream = streamText({
    model: toLanguageModel(settings, plan.model),
    instructions: plan.system,
    messages: toMessages(plan),
    output: proposalOutput,
    maxOutputTokens: plan.maxOutputTokens,
    maxRetries: 1,
    providerOptions: toProviderOptions(plan.model),
    abortSignal: AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(RUN_TIMEOUT_MS),
    ]),
    onError: ({ error }) => {
      progress.providerReason = toProviderFailureReason(error)
    },
  })
  const end = await followStream(
    ctx,
    ref,
    stream.partialOutputStream,
    controller,
  )
  progress.writtenText = end.writtenText
  const unfinishedUsage = toUsageOfUnfinishedRun(plan, end.writtenText)
  if (end.kind === 'stopped') {
    await reportFailure(
      ctx,
      ref,
      { kind: 'provider', reason: 'unavailable' },
      unfinishedUsage,
    )
    return
  }
  const endReason = toEndedWithoutAnswer(await stream.finishReason)
  if (endReason !== null) {
    await reportFailure(
      ctx,
      ref,
      { kind: 'provider', reason: endReason },
      toRunUsage(await stream.usage),
    )
    return
  }
  const [output, usage] = await Promise.all([stream.output, stream.usage])
  await ctx.runMutation(internal.ai.completeRun, {
    ...ref,
    text: output.text,
    rationale: output.rationale,
    usage: toRunUsage(usage),
  })
}

/** Why a finished stream has no answer to use: refused, or cut for room. */
function toEndedWithoutAnswer(finishReason: string): ProviderReason | null {
  if (finishReason === 'content-filter') {
    return 'refusal'
  }
  return finishReason === 'length' ? 'cut-off' : null
}

export async function executeRun(ctx: ActionCtx, ref: RunRef): Promise<void> {
  const plan = await ctx.runQuery(internal.ai.readRun, ref)
  if (plan.kind === 'skip') {
    // Not running any more (cancelled before it began): what was set aside
    // is given back; for a try that was replaced, this changes nothing.
    await reportFailure(
      ctx,
      ref,
      { kind: 'provider', reason: 'unavailable' },
      { inputTokens: 0, outputTokens: 0 },
    )
    return
  }
  const settings = readAiProviderSettings()
  if (settings === null) {
    await reportFailure(
      ctx,
      ref,
      { kind: 'provider', reason: 'unavailable' },
      { inputTokens: 0, outputTokens: 0 },
    )
    return
  }
  const progress: RunProgress = { writtenText: '', providerReason: null }
  try {
    await streamProposal(ctx, ref, { plan, settings }, progress)
  } catch (error) {
    await reportFailure(
      ctx,
      ref,
      {
        kind: 'provider',
        reason: progress.providerReason ?? toProviderFailureReason(error),
      },
      toUsageOfUnfinishedRun(plan, progress.writtenText),
    )
  }
}
