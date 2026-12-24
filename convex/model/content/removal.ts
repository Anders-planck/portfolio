import { ConvexError } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { readDraftSnapshot } from './drafts'
import { findPublishedPointer } from './pointers'
import type { Collection, DocumentRef, Snapshot } from './snapshot'

/**
 * Collections whose documents the owner can delete while they are live: the
 * document stays online, and the next publish that carries it takes it off.
 */
const REMOVABLE_COLLECTIONS: readonly Collection[] = [
  'note',
  'milestone',
  'project',
]

export function isRemovable(collection: Collection) {
  return REMOVABLE_COLLECTIONS.includes(collection)
}

/**
 * The drafts chosen, and the deleted documents chosen to go offline (still
 * live, with no draft). The CMS offers nothing else, so any other missing
 * draft is a programming error, not a result the owner has to handle.
 */
export async function readSelection(ctx: QueryCtx, selection: DocumentRef[]) {
  const snapshots: Snapshot[] = []
  const removed: DocumentRef[] = []
  for (const { collection, key } of selection) {
    const snapshot = await readDraftSnapshot(ctx, { collection, key })
    if (snapshot !== null) {
      snapshots.push(snapshot)
    } else if (
      isRemovable(collection) &&
      (await findPublishedPointer(ctx, { collection, key })) !== null
    ) {
      removed.push({ collection, key })
    } else {
      throw new ConvexError({
        code: 'NO_DRAFT',
        message: `No draft for ${collection}/${key}`,
      })
    }
  }
  return { snapshots, removed }
}
