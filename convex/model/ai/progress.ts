import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { MAX_METRICS } from '../metrics/tables'
import { readReservedTermMatcher } from '../reserved/terms'
import { toEstimatedCostUsd } from './cost'
import { checkProposal, type ProposalCheckOutcome } from './proposalcheck'
import { toSuggestionTransition } from './suggestionstate'
import type { SuggestionFailure } from './tables'

/**
 * What a run writes into its row while it goes and when it ends (README).
 * Every text passes the publish rules before it is stored, so a proposal
 * that breaks one is never shown, not even while it streams (ADR 0006).
 */

/** A rationale is one or two sentences; a model that writes more is cut. */
const MAX_RATIONALE_LENGTH = 600

export interface RunUsage {
  inputTokens: number
  outputTokens: number
}

/** Judges a text of one run against the rules, with the owner's data read once. */
async function readProposalJudge(ctx: QueryCtx, row: Doc<'aiSuggestions'>) {
  const [matcher, metrics] = await Promise.all([
    readReservedTermMatcher(ctx),
    ctx.db.query('metrics').take(MAX_METRICS),
  ])
  const knownMetricKeys = new Set(metrics.map((metric) => metric.key))
  return {
    hasReservedTerm: (text: string) => matcher.hasTermIn(text),
    judge: (text: string, isPartial: boolean): ProposalCheckOutcome =>
      checkProposal({
        text,
        source: row.source,
        mode: row.mode,
        knownMetricKeys,
        hasReservedTerm: (candidate) => matcher.hasTermIn(candidate),
        isPartial,
      }),
  }
}

function toFailedPatch(
  failure: SuggestionFailure,
  now: number,
  spent?: { row: Doc<'aiSuggestions'>; usage: RunUsage },
) {
  return {
    status: 'failed' as const,
    // A proposal that broke a rule is wiped, not kept out of sight.
    after: '',
    rationale: '',
    failure,
    updatedAt: now,
    ...(spent === undefined ? {} : toSpentPatch(spent.row, spent.usage)),
  }
}

/** The row's totals once `usage` is added to what earlier runs of it cost. */
function toSpentPatch(row: Doc<'aiSuggestions'>, usage: RunUsage) {
  return {
    inputTokens: row.inputTokens + usage.inputTokens,
    outputTokens: row.outputTokens + usage.outputTokens,
    estimatedCostUsd:
      row.estimatedCostUsd + toEstimatedCostUsd(row.model, usage),
  }
}

/**
 * Stores the text written so far. Answers whether the run goes on: not when
 * the owner cancelled it, nor when what it wrote broke a rule (then the run
 * has failed and its text is gone).
 */
export async function recordProgress(
  ctx: MutationCtx,
  progress: {
    suggestionId: Id<'aiSuggestions'>
    text: string
    rationale: string
  },
  now: number,
): Promise<'continue' | 'stop'> {
  const row = await ctx.db.get(progress.suggestionId)
  if (row?.status !== 'running') {
    return 'stop'
  }
  const { judge } = await readProposalJudge(ctx, row)
  const outcome = judge(progress.text, true)
  if (outcome.kind === 'refused') {
    await ctx.db.patch(
      row._id,
      toFailedPatch({ kind: 'output-refused', reason: outcome.reason }, now),
    )
    return 'stop'
  }
  await ctx.db.patch(row._id, {
    after: progress.text,
    rationale: progress.rationale.slice(0, MAX_RATIONALE_LENGTH),
    updatedAt: now,
  })
  return 'continue'
}

/**
 * The model finished: the whole text is judged once more. It becomes the
 * proposal (`ready`) or, if it breaks a rule, a failure with no text. A run
 * the owner cancelled meanwhile only gets its cost recorded.
 */
export async function finishRun(
  ctx: MutationCtx,
  completion: {
    suggestionId: Id<'aiSuggestions'>
    text: string
    rationale: string
    usage: RunUsage
  },
  now: number,
): Promise<void> {
  const row = await ctx.db.get(completion.suggestionId)
  if (row === null) {
    return
  }
  const spent = toSpentPatch(row, completion.usage)
  const transition = toSuggestionTransition(row.status, 'finish')
  if (transition.kind !== 'moved') {
    await ctx.db.patch(row._id, { ...spent, updatedAt: now })
    return
  }
  const { judge, hasReservedTerm } = await readProposalJudge(ctx, row)
  const outcome = judge(completion.text, false)
  if (outcome.kind === 'refused') {
    await ctx.db.patch(
      row._id,
      toFailedPatch({ kind: 'output-refused', reason: outcome.reason }, now, {
        row,
        usage: completion.usage,
      }),
    )
    return
  }
  const rationale = completion.rationale.slice(0, MAX_RATIONALE_LENGTH)
  await ctx.db.patch(row._id, {
    status: transition.status,
    after: outcome.text,
    // A rationale that repeats a reserved term is left out, not shown.
    rationale: hasReservedTerm(rationale) ? '' : rationale,
    ...spent,
    updatedAt: now,
  })
}

/** The model could not answer (timeout, rate limit, refusal): the run failed. */
export async function failRun(
  ctx: MutationCtx,
  failure: {
    suggestionId: Id<'aiSuggestions'>
    failure: SuggestionFailure
    usage: RunUsage
  },
  now: number,
): Promise<void> {
  const row = await ctx.db.get(failure.suggestionId)
  if (row === null) {
    return
  }
  const transition = toSuggestionTransition(row.status, 'fail')
  if (transition.kind !== 'moved') {
    await ctx.db.patch(row._id, {
      ...toSpentPatch(row, failure.usage),
      updatedAt: now,
    })
    return
  }
  await ctx.db.patch(
    row._id,
    toFailedPatch(failure.failure, now, { row, usage: failure.usage }),
  )
}
