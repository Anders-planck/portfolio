import type { QueryCtx } from '../../_generated/server'
import { readPublishedSnapshotsOf } from '../content/pointers'
import { readNoteDrafts } from './drafts'

/**
 * The key of every project a note links, in its draft or in its live
 * version, so a project a note still points at is never deleted.
 */
export async function readLinkedProjectKeys(
  ctx: QueryCtx,
): Promise<ReadonlySet<string>> {
  const drafts = await readNoteDrafts(ctx)
  const live = await readPublishedSnapshotsOf(ctx, 'note')
  return new Set([
    ...drafts.flatMap((draft) => draft.linkedProjectKeys),
    ...live.flatMap((snapshot) =>
      snapshot.collection === 'note' ? snapshot.fields.linkedProjectKeys : [],
    ),
  ])
}
