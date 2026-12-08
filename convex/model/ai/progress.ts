import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { MAX_METRICS } from '../metrics/tables'
import { readReservedTermMatcher } from '../reserved/terms'
import type { RunUsage } from './cost'
import { changeLedger } from './ledger'
import { checkProposal, type ProposalCheckOutcome } from './proposalcheck'
import { isInFlight, type SettledPatch, settleRun } from './settle'
import { toSuggestionTransition } from './suggestionstate'
import type { SuggestionFailure } from './tables'

/**
 * What a run writes into its row while it goes and when it ends (README).
 * Every text passes the publish rules before it is stored, so a proposal
 * that breaks one is never shown, not even while it streams (ADR 0006).
 * Every report names the try it comes from: what an older try says after a
 * cancel and a retry is ignored, so one run writes into a row at a time.
 */

/** A rationale is one or two sentences; a model that writes more is cut. */
const MAX_RATIONALE_LENGTH = 600

/** Which try of which row a report is about. */
export interface RunRef {
  suggestionId: Id<'aiSuggestions'>
  attempt: number
}

/** Judges a text of one run against the rules, with the owner's data read once. */
async function readProposalJudge(ctx: QueryCtx, row: Doc<'aiSuggestions'>) {
  const [matcher, metrics] = await Promise.all([
    readReservedTermMatcher(ctx),
    ctx.db.query('metrics').take(MAX_METRICS),
  ])
  const knownMetricKeys = new Set(metrics.map((metric) => metric.key))
  return {
    /** A rationale that repeats a reserved term is left out, not shown. */
    toShownRationale: (rationale: string) => {
      const cut = rationale.slice(0, MAX_RATIONALE_LENGTH)
      return matcher.hasTermIn(cut) ? '' : cut
    },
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
  settled: Partial<SettledPatch> = {},
) {
  return {
    status: 'failed' as const,
    // A proposal that broke a rule is wiped, not kept out of sight.
    after: '',
    rationale: '',
    failure,
    updatedAt: now,
    ...settled,
  }
}

/** The row of a report, if the report is from its current try. */
async function findRowOfTry(ctx: MutationCtx, run: RunRef) {
  const row = await ctx.db.get(run.suggestionId)
  return row !== null && row.attempt === run.attempt ? row : null
}

/**
 * Stores the text written so far. Answers whether the run goes on: not when
 * the owner cancelled it, when a newer try took the row, nor when what it
 * wrote broke a rule (then the run has failed and its text is gone).
 */
export async function recordProgress(
  ctx: MutationCtx,
  progress: RunRef & { text: string; rationale: string },
  now: number,
): Promise<'continue' | 'stop'> {
  const row = await findRowOfTry(ctx, progress)
  if (row?.status !== 'running') {
    return 'stop'
  }
  const { judge, toShownRationale } = await readProposalJudge(ctx, row)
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
    rationale: toShownRationale(progress.rationale),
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
  completion: RunRef & { text: string; rationale: string; usage: RunUsage },
  now: number,
): Promise<void> {
  const row = await findRowOfTry(ctx, completion)
  if (row === null || !isInFlight(row)) {
    return
  }
  const settled = await settleRun(ctx, { row, usage: completion.usage }, now)
  const transition = toSuggestionTransition(row.status, 'finish')
  if (transition.kind !== 'moved') {
    await ctx.db.patch(row._id, { ...settled, updatedAt: now })
    return
  }
  const { judge, toShownRationale } = await readProposalJudge(ctx, row)
  const outcome = judge(completion.text, false)
  if (outcome.kind === 'refused') {
    await ctx.db.patch(
      row._id,
      toFailedPatch(
        { kind: 'output-refused', reason: outcome.reason },
        now,
        settled,
      ),
    )
    return
  }
  await changeLedger(ctx, { pendingCount: 1 }, now)
  await ctx.db.patch(row._id, {
    ...settled,
    status: transition.status,
    after: outcome.text,
    rationale: toShownRationale(completion.rationale),
    updatedAt: now,
  })
}

/** The model could not answer (timeout, rate limit, refusal): the run failed. */
export async function failRun(
  ctx: MutationCtx,
  failure: RunRef & { failure: SuggestionFailure; usage: RunUsage },
  now: number,
): Promise<void> {
  const row = await findRowOfTry(ctx, failure)
  if (row === null || !isInFlight(row)) {
    return
  }
  const settled = await settleRun(ctx, { row, usage: failure.usage }, now)
  const transition = toSuggestionTransition(row.status, 'fail')
  await ctx.db.patch(
    row._id,
    transition.kind === 'moved'
      ? toFailedPatch(failure.failure, now, settled)
      : { ...settled, updatedAt: now },
  )
}
