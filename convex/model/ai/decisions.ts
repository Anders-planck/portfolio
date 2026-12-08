import { type Infer, v } from 'convex/values'

import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx } from '../../_generated/server'
import { restoreAltBeforeAi, saveAcceptedAiAlt } from '../media/alts'
import { readReservedTermMatcher } from '../reserved/terms'
import { SOURCE_LOCALE } from '../translations/fields'
import { writeMarks } from '../translations/marks'
import { toTextHash } from '../translations/status'
import { isTranslationMode } from './modes'
import {
  type SuggestionEvent,
  suggestionStatusValidator,
  toSuggestionTransition,
} from './suggestionstate'

/**
 * The commands of the owner on a suggestion (README): cancel while it runs,
 * accept, reject with a reason, undo an accept. A repeated command changes
 * nothing (DATA-06). Accepting records the decision and what it implies on
 * the server (a translation's "da rivedere" mark, an image's alt); the text
 * of a field itself is put into the draft by the editor the owner is in,
 * through that editor's own save, so no editor is ever out of step.
 */

export const decisionOutcomeValidator = v.union(
  v.object({ kind: v.literal('done'), status: suggestionStatusValidator }),
  v.object({
    kind: v.literal('refused'),
    reason: v.union(
      v.literal('no-suggestion'),
      v.literal('not-allowed'),
      v.literal('reason-required'),
      v.literal('reserved-term'),
    ),
  }),
)
export type DecisionOutcome = Infer<typeof decisionOutcomeValidator>

/** Longest reason an owner gives for turning a proposal down. */
export const MAX_REJECT_REASON_LENGTH = 300

type Decided =
  | {
      kind: 'moved'
      row: Doc<'aiSuggestions'>
      status: Doc<'aiSuggestions'>['status']
    }
  | { kind: 'unchanged'; row: Doc<'aiSuggestions'> }
  | Extract<DecisionOutcome, { kind: 'refused' }>

async function decide(
  ctx: MutationCtx,
  suggestionId: Id<'aiSuggestions'>,
  event: SuggestionEvent,
): Promise<Decided> {
  const row = await ctx.db.get(suggestionId)
  if (row === null) {
    return { kind: 'refused', reason: 'no-suggestion' }
  }
  const transition = toSuggestionTransition(row.status, event)
  if (transition.kind === 'refused') {
    return { kind: 'refused', reason: 'not-allowed' }
  }
  return transition.kind === 'moved'
    ? { kind: 'moved', row, status: transition.status }
    : { kind: 'unchanged', row }
}

/**
 * The owner stops a run. The action sees it at its next write, stops the
 * model and reports what the run cost until then (`progress.ts`).
 */
export async function cancelSuggestion(
  ctx: MutationCtx,
  suggestionId: Id<'aiSuggestions'>,
  now: number,
): Promise<DecisionOutcome> {
  const decided = await decide(ctx, suggestionId, 'cancel')
  if (decided.kind === 'refused') {
    return decided
  }
  if (decided.kind === 'unchanged') {
    return { kind: 'done', status: decided.row.status }
  }
  await ctx.db.patch(decided.row._id, {
    status: decided.status,
    updatedAt: now,
  })
  return { kind: 'done', status: decided.status }
}

/** What the server does when a proposal is accepted, beyond the decision. */
async function applyAcceptance(
  ctx: MutationCtx,
  row: Doc<'aiSuggestions'>,
  now: number,
): Promise<'applied' | 'reserved-term'> {
  const { target } = row
  if (target.kind === 'media-alt') {
    const outcome = await saveAcceptedAiAlt(
      ctx,
      { mediaId: target.mediaId, locale: target.locale, alt: row.after },
      now,
    )
    return outcome.kind === 'saved' ? 'applied' : 'reserved-term'
  }
  if (isTranslationMode(row.mode) && target.locale !== SOURCE_LOCALE) {
    // A machine translation is "da rivedere" until the owner reads it.
    await writeMarks(
      ctx,
      { collection: target.collection, key: target.key, locale: target.locale },
      [
        {
          field: target.field,
          sourceHash: toTextHash(row.source),
          textHash: toTextHash(row.after),
          state: 'to-review',
        },
      ],
      now,
    )
  }
  return 'applied'
}

/** The owner takes the proposal; the term list is read again, it may have grown. */
export async function acceptSuggestion(
  ctx: MutationCtx,
  suggestionId: Id<'aiSuggestions'>,
  now: number,
): Promise<DecisionOutcome> {
  const decided = await decide(ctx, suggestionId, 'accept')
  if (decided.kind === 'refused') {
    return decided
  }
  if (decided.kind === 'unchanged') {
    return { kind: 'done', status: decided.row.status }
  }
  const { row } = decided
  const matcher = await readReservedTermMatcher(ctx)
  if (matcher.hasTermIn(row.after)) {
    return { kind: 'refused', reason: 'reserved-term' }
  }
  if ((await applyAcceptance(ctx, row, now)) === 'reserved-term') {
    return { kind: 'refused', reason: 'reserved-term' }
  }
  await ctx.db.patch(row._id, {
    status: decided.status,
    decidedAt: now,
    updatedAt: now,
  })
  return { kind: 'done', status: decided.status }
}

/** The owner turns the proposal down and says why. */
export async function rejectSuggestion(
  ctx: MutationCtx,
  request: { suggestionId: Id<'aiSuggestions'>; reason: string },
  now: number,
): Promise<DecisionOutcome> {
  const reason = request.reason.trim().slice(0, MAX_REJECT_REASON_LENGTH)
  if (reason === '') {
    return { kind: 'refused', reason: 'reason-required' }
  }
  const decided = await decide(ctx, request.suggestionId, 'reject')
  if (decided.kind === 'refused') {
    return decided
  }
  if (decided.kind === 'moved') {
    await ctx.db.patch(decided.row._id, {
      status: decided.status,
      rejectReason: reason,
      decidedAt: now,
      updatedAt: now,
    })
    return { kind: 'done', status: decided.status }
  }
  return { kind: 'done', status: decided.row.status }
}

/** The owner takes an accepted proposal back: the proposal waits for them again. */
export async function undoSuggestion(
  ctx: MutationCtx,
  suggestionId: Id<'aiSuggestions'>,
  now: number,
): Promise<DecisionOutcome> {
  const decided = await decide(ctx, suggestionId, 'undo')
  if (decided.kind === 'refused') {
    return decided
  }
  if (decided.kind === 'moved') {
    const { row } = decided
    if (row.target.kind === 'media-alt') {
      await restoreAltBeforeAi(
        ctx,
        {
          mediaId: row.target.mediaId,
          locale: row.target.locale,
          alt: row.before,
        },
        now,
      )
    }
    await ctx.db.patch(row._id, {
      status: decided.status,
      decidedAt: undefined,
      updatedAt: now,
    })
    return { kind: 'done', status: decided.status }
  }
  return { kind: 'done', status: decided.row.status }
}
