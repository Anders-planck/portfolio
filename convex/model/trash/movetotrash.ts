import type { MutationCtx } from '../../_generated/server'
import { recordActivity } from '../activity/log'
import type { Snapshot } from '../content/snapshot'

/** Keeps a deleted draft whole in the trash; the caller then deletes it. */
export async function moveDraftToTrash(
  ctx: MutationCtx,
  snapshot: Snapshot,
  now: number,
) {
  const { collection, key } = snapshot
  await ctx.db.insert('trash', {
    collection,
    key,
    snapshot,
    deletedAt: now,
  })
  await recordActivity(ctx, { kind: 'moved-to-trash', collection, key }, now)
}
