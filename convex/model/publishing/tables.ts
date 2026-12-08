import { defineTable } from 'convex/server'
import { v } from 'convex/values'

import { collectionValidator } from '../content/snapshot'

/**
 * One light row per document that has versions, kept in the transaction
 * that writes a version, so Cronologia lists documents without reading any
 * snapshot.
 */
export const HISTORY_TABLES = {
  versionedDocuments: defineTable({
    collection: collectionValidator,
    key: v.string(),
    /** The Italian title as of the latest version. */
    title: v.string(),
    versionCount: v.number(),
    lastVersionAt: v.number(),
  })
    .index('by_collection_and_key', ['collection', 'key'])
    .index('by_last_version_at', ['lastVersionAt']),
}
