import { type Infer, v } from 'convex/values'

import { internal } from '../../_generated/api'
import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { readAiMonthlyBudgetUsd, readAiProviderSettings } from '../env'
import { readReservedTermMatcher } from '../reserved/terms'
import { toMonthStartMs, toWorstCaseCostUsd } from './cost'
import { AI_MODE_SPECS, type AiMode } from './modes'
import {
  type StartRefusalReason,
  startRefusalReasonValidator,
} from './refusals'
import { findSuggestionsOfDocument } from './rows'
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
}

type RunPreparation =
  | ({ kind: 'ready' } & RunPlan)
  | { kind: 'refused'; reason: StartRefusalReason }

/** What this month's runs cost so far (running ones count when they finish). */
async function readSpentThisMonthUsd(ctx: QueryCtx, now: number) {
  const rows = await ctx.db
    .query('aiSuggestions')
    .withIndex('by_created_at', (query) =>
      query.gte('createdAt', toMonthStartMs(now)),
    )
    .collect()
  return rows.reduce((total, row) => total + row.estimatedCostUsd, 0)
}

/** Whether the run fits what is left of the month's budget. */
export async function isWithinBudget(
  ctx: QueryCtx,
  request: { mode: AiMode; inputCharacters: number },
  now: number,
): Promise<boolean> {
  const { model, maxOutputTokens } = AI_MODE_SPECS[request.mode]
  const worstCase = toWorstCaseCostUsd(model, {
    inputCharacters: request.inputCharacters,
    maxOutputTokens,
  })
  const spent = await readSpentThisMonthUsd(ctx, now)
  return spent + worstCase <= readAiMonthlyBudgetUsd()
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
  const isAffordable = await isWithinBudget(
    ctx,
    { mode: request.mode, inputCharacters: source.length },
    now,
  )
  return isAffordable
    ? { kind: 'ready', before, source }
    : refuse('budget-exceeded')
}

function scheduleRun(ctx: MutationCtx, suggestionId: Id<'aiSuggestions'>) {
  return ctx.scheduler.runAfter(0, internal.aiRun.runSuggestion, {
    suggestionId,
  })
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
  await Promise.all(
    sameTarget
      .filter((row) => row.status === 'ready')
      .map((row) =>
        ctx.db.patch(row._id, {
          status: 'rejected',
          rejectReason: 'regenerated',
          decidedAt: now,
          updatedAt: now,
        }),
      ),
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
    createdAt: now,
    updatedAt: now,
  })
  await scheduleRun(ctx, suggestionId)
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
  await ctx.db.patch(suggestionId, {
    status: transition.status,
    before: plan.before,
    source: plan.source,
    after: '',
    rationale: '',
    failure: undefined,
    updatedAt: now,
  })
  await scheduleRun(ctx, suggestionId)
  return { kind: 'started', suggestionId }
}
