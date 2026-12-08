import { type Infer, v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { toMilestoneFields } from '../content/milestone'
import { findMilestoneDraft } from '../content/milestonedraft'

/** A step draft at the revision the owner saw. */
export const reviewedMilestoneValidator = v.object({
  key: v.string(),
  revision: v.number(),
})

export const swapOutcomeValidator = v.union(
  v.object({
    kind: v.literal('swapped'),
    /** The new revisions: what publish checks against. */
    first: reviewedMilestoneValidator,
    second: reviewedMilestoneValidator,
  }),
  /** A draft changed since the owner saw it, so nothing was swapped. */
  v.object({ kind: v.literal('stale') }),
  v.object({ kind: v.literal('missing') }),
)
export type SwapOutcome = Infer<typeof swapOutcomeValidator>

/**
 * Swaps the face numbers two step drafts hold, in one mutation, so no other
 * save can fall between the two writes and neither step is ever left alone
 * on a face. A revision that is not the draft's current one (an autosave
 * landed since the owner looked) swaps nothing. Both revisions move, so the
 * pair publishes together at the revisions returned.
 */
export async function swapMilestoneFaces(
  ctx: MutationCtx,
  first: Infer<typeof reviewedMilestoneValidator>,
  second: Infer<typeof reviewedMilestoneValidator>,
  savedAt: number,
): Promise<SwapOutcome> {
  if (first.key === second.key) {
    throw new Error('A step cannot swap faces with itself')
  }
  const [firstDraft, secondDraft] = await Promise.all([
    findMilestoneDraft(ctx, first.key),
    findMilestoneDraft(ctx, second.key),
  ])
  if (firstDraft === null || secondDraft === null) {
    return { kind: 'missing' }
  }
  if (
    firstDraft.revision !== first.revision ||
    secondDraft.revision !== second.revision
  ) {
    return { kind: 'stale' }
  }
  await ctx.db.patch(firstDraft._id, {
    faceNumber: toMilestoneFields(secondDraft).faceNumber,
    revision: firstDraft.revision + 1,
    updatedAt: savedAt,
  })
  await ctx.db.patch(secondDraft._id, {
    faceNumber: toMilestoneFields(firstDraft).faceNumber,
    revision: secondDraft.revision + 1,
    updatedAt: savedAt,
  })
  return {
    kind: 'swapped',
    first: { key: first.key, revision: firstDraft.revision + 1 },
    second: { key: second.key, revision: secondDraft.revision + 1 },
  }
}
