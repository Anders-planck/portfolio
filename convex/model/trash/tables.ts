import { defineTable } from 'convex/server'
import { v } from 'convex/values'

import { collectionValidator } from '../content/snapshot'
import { storedSnapshotValidator } from '../content/storedsnapshot'

/**
 * The trash: a deleted draft kept whole, so the owner can bring it back
 * (story 44). A note may be deleted while live: its versions stay, and the
 * next publish that carries the removal takes it off the site. «Elimina per
 * sempre» deletes the entry, and with it every language it holds. A deleted
 * media is not here: it keeps its own row, marked (`media/remove.ts`).
 */
export const TRASH_TABLES = {
  trash: defineTable({
    collection: collectionValidator,
    key: v.string(),
    /** The draft as it was when deleted, in the shape versions store. */
    snapshot: storedSnapshotValidator,
    deletedAt: v.number(),
  })
    .index('by_deleted_at', ['deletedAt'])
    .index('by_collection_and_key', ['collection', 'key']),
}

/** What one read of the trash lists: the latest deletions. */
export const TRASH_PAGE_SIZE = 100
