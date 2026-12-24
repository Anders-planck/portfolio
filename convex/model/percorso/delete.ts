import type { MutationCtx } from '../../_generated/server'
import {
  findMilestoneDraft,
  readMilestoneDraftSnapshot,
} from '../content/milestonedraft'
import { unscheduleDocument } from '../content/unschedule'
import { moveDraftToTrash } from '../trash/movetotrash'

/**
 * Moves a step's draft to the trash with every locale. A scheduled release
 * no longer carries it; a live step stays on Percorso until the next publish
 * takes it off (Pubblica lists it as a removal).
 */
export async function deleteMilestoneDraft(
  ctx: MutationCtx,
  key: string,
  now: number,
): Promise<{ kind: 'deleted' } | { kind: 'not-found' }> {
  const milestone = await findMilestoneDraft(ctx, key)
  const snapshot = await readMilestoneDraftSnapshot(ctx, key)
  if (milestone === null || snapshot === null) {
    return { kind: 'not-found' }
  }
  await moveDraftToTrash(ctx, snapshot, now)
  await unscheduleDocument(ctx, { collection: 'milestone', key })
  await ctx.db.delete(milestone._id)
  return { kind: 'deleted' }
}
