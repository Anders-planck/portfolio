import { type Infer, v } from 'convex/values'

import { internal } from '../../_generated/api'
import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { readAiMonthlyBudgetUsd, readAiProviderSettings } from '../env'
import { readReservedTermMatcher } from '../reserved/terms'
import { toEstimatedUsageFromCharacters, toWorstCaseCostUsd } from './cost'
import { changeLedger, readLedger } from './ledger'
import { AI_MODE_SPECS, type AiMode } from './modes'
import {
  type StartRefusalReason,
  startRefusalReasonValidator,
} from './refusals'
import { findSuggestionsOfDocument } from './rows'
import { isInFlight, settleRun } from './settle'
import { toSuggestionTransition } from './suggestionstate'
import type { SuggestionTarget } from './tables'
import {
  isSameTarget,
  readSuggestionTarget,
  toDocumentPathOfTarget,
} from './target'

/**
 * Starting a run (README): the checks that come before a model is asked, and
 * the row the CMS then follows. Nothing is sent anywhere here; the action
 * `aiRun.runSuggestion` does that, for a row that is `running`.
 */

const FIRST_ATTEMPT = 1

/** A text longer than this is not sent: the request cap, in characters. */
export const MAX_SOURCE_LENGTH = 30_000

export const startOutcomeValidator = v.union(
  v.object({ kind: v.literal('started'), suggestionId: v.id('aiSuggestions') }),
  v.object({ kind: v.literal('refused'), reason: startRefusalReasonValidator }),
)
export type StartOutcome = Infer<typeof startOutcomeValidator>

interface RunPlan {
  before: string
  source: string
  /** The most the run can cost: set aside from the budget while it goes. */
  worstCaseUsd: number
}

type RunPreparation =
  | ({ kind: 'ready' } & RunPlan)
  | { kind: 'refused'; reason: StartRefusalReason }

/** The most a run of `mode` over `inputCharacters` of text can cost. */
function toWorstCaseOfRun(mode: AiMode, inputCharacters: number): number {
  const { model, maxOutputTokens } = AI_MODE_SPECS[mode]
  return toWorstCaseCostUsd(model, { inputCharacters, maxOutputTokens })
}

/**
 * Whether the run fits what is left of the month's budget: what finished
 * runs cost and what the running ones may still cost count before it.
 */
async function isWithinBudget(
  ctx: QueryCtx,
  worstCaseUsd: number,
  now: number,
): Promise<boolean> {
  const { spentUsd, reservedUsd } = await readLedger(ctx, now)
  return spentUsd + reservedUsd + worstCaseUsd <= readAiMonthlyBudgetUsd()
}

/**
 * Everything that can say no before a run starts, in order: the provider is
 * set, the target is readable and is not a reserved project, there is a text
 * to work on, it is not too long nor holds a reserved term, and the budget
 * has room. Writes nothing.
 */
export async function prepareRun(
  ctx: QueryCtx,
  request: { target: SuggestionTarget; mode: AiMode },
  now: number,
): Promise<RunPreparation> {
  const refuse = (reason: StartRefusalReason) =>
    ({ kind: 'refused', reason }) as const
  if (readAiProviderSettings() === null) {
    return refuse('not-configured')
  }
  const reading = await readSuggestionTarget(ctx, request.target, request.mode)
  if (reading.kind === 'refused') {
    return reading
  }
  const { before, source } = reading
  if (request.mode !== 'alt-text' && source.trim() === '') {
    return refuse('no-source')
  }
  if (source.length > MAX_SOURCE_LENGTH) {
    return refuse('source-too-long')
  }
  const matcher = await readReservedTermMatcher(ctx)
  if (matcher.hasTermIn(source) || matcher.hasTermIn(before)) {
    return refuse('reserved-term-in-source')
  }
  const worstCaseUsd = toWorstCaseOfRun(request.mode, source.length)
  return (await isWithinBudget(ctx, worstCaseUsd, now))
    ? { kind: 'ready', before, source, worstCaseUsd }
    : refuse('budget-exceeded')
}

/** Schedules the action for one try of a row; what an older try reports is ignored. */
/**
 * A run the owner cancelled may not have reported yet; a retry replaces it,
 * so it is charged now for what it wrote (its late report is then ignored).
 */
async function settleUnreportedRun(
  ctx: MutationCtx,
  row: Doc<'aiSuggestions'>,
  now: number,
) {
  if (!isInFlight(row)) {
    return {}
  }
  const usage = toEstimatedUsageFromCharacters({
    inputCharacters: row.source.length,
    outputCharacters: row.after.length,
  })
  return settleRun(ctx, { row, usage }, now)
}

function scheduleRun(
  ctx: MutationCtx,
  run: { suggestionId: Id<'aiSuggestions'>; attempt: number },
) {
  return ctx.scheduler.runAfter(0, internal.aiRun.runSuggestion, run)
}

/**
 * Starts a run for a target. A run already going for it is returned instead
 * of a second one (a double click is harmless); a proposal still waiting for
 * a decision is set aside as regenerated, so one target never holds two.
 */
export async function startSuggestion(
  ctx: MutationCtx,
  request: { target: SuggestionTarget; mode: AiMode },
  now: number,
): Promise<StartOutcome> {
  const { target, mode } = request
  const documentRows = await findSuggestionsOfDocument(
    ctx,
    toDocumentPathOfTarget(target),
  )
  const sameTarget = documentRows.filter((row) =>
    isSameTarget(row.target, target),
  )
  const running = sameTarget.find((row) => row.status === 'running')
  if (running !== undefined) {
    return { kind: 'started', suggestionId: running._id }
  }
  const plan = await prepareRun(ctx, request, now)
  if (plan.kind === 'refused') {
    return plan
  }
  const setAside = sameTarget.filter((row) => row.status === 'ready')
  await Promise.all(
    setAside.map((row) =>
      ctx.db.patch(row._id, {
        status: 'rejected',
        rejectReason: 'regenerated',
        decidedAt: now,
        updatedAt: now,
      }),
    ),
  )
  await changeLedger(
    ctx,
    {
      pendingCount: -setAside.length,
      reservedUsd: plan.worstCaseUsd,
      requestCount: 1,
    },
    now,
  )
  const suggestionId = await ctx.db.insert('aiSuggestions', {
    target,
    documentPath: toDocumentPathOfTarget(target),
    mode,
    status: 'running',
    before: plan.before,
    source: plan.source,
    after: '',
    rationale: '',
    model: AI_MODE_SPECS[mode].model,
    inputTokens: 0,
    outputTokens: 0,
    estimatedCostUsd: 0,
    attempt: FIRST_ATTEMPT,
    reservedCostUsd: plan.worstCaseUsd,
    createdAt: now,
    updatedAt: now,
  })
  await scheduleRun(ctx, { suggestionId, attempt: FIRST_ATTEMPT })
  return { kind: 'started', suggestionId }
}

/** Runs a failed or cancelled suggestion again, from the text as it is now. */
export async function retrySuggestion(
  ctx: MutationCtx,
  suggestionId: Id<'aiSuggestions'>,
  now: number,
): Promise<StartOutcome> {
  const row: Doc<'aiSuggestions'> | null = await ctx.db.get(suggestionId)
  if (row === null) {
    return { kind: 'refused', reason: 'no-suggestion' }
  }
  const transition = toSuggestionTransition(row.status, 'retry')
  if (transition.kind === 'unchanged') {
    return { kind: 'started', suggestionId }
  }
  if (transition.kind === 'refused') {
    return { kind: 'refused', reason: 'not-retryable' }
  }
  const plan = await prepareRun(
    ctx,
    { target: row.target, mode: row.mode },
    now,
  )
  if (plan.kind === 'refused') {
    return plan
  }
  const attempt = row.attempt + 1
  const settled = await settleUnreportedRun(ctx, row, now)
  await changeLedger(
    ctx,
    { reservedUsd: plan.worstCaseUsd, requestCount: 1 },
    now,
  )
  await ctx.db.patch(suggestionId, {
    ...settled,
    status: transition.status,
    before: plan.before,
    source: plan.source,
    after: '',
    rationale: '',
    failure: undefined,
    attempt,
    reservedCostUsd: plan.worstCaseUsd,
    updatedAt: now,
  })
  await scheduleRun(ctx, { suggestionId, attempt })
  return { kind: 'started', suggestionId }
}
