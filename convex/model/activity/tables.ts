import { defineTable } from 'convex/server'
import { v } from 'convex/values'

import { collectionValidator } from '../content/snapshot'
import { configurableRuleKeyValidator } from '../rules/catalog'

/**
 * The activity log (story 50): what happened to the site and to the owner's
 * access, one row per event, written in the same transaction as the event.
 * It names documents and releases, never their text, and never a reserved
 * term (ADR 0009).
 */

/** What happened. A variant per event, handled exhaustively by the CMS. */
export const activityEntryValidator = v.union(
  v.object({
    kind: v.literal('published'),
    releaseId: v.id('releases'),
    documentCount: v.number(),
  }),
  v.object({
    kind: v.literal('scheduled'),
    releaseId: v.id('releases'),
    scheduledAt: v.number(),
  }),
  v.object({
    kind: v.literal('schedule-applied'),
    releaseId: v.id('releases'),
  }),
  v.object({
    kind: v.literal('schedule-failed'),
    releaseId: v.id('releases'),
    reason: v.union(
      v.literal('rules'),
      v.literal('conflict'),
      v.literal('trash'),
    ),
  }),
  v.object({
    kind: v.literal('rolled-back'),
    releaseId: v.id('releases'),
    restoredReleaseId: v.id('releases'),
  }),
  v.object({
    kind: v.literal('version-restored'),
    collection: collectionValidator,
    key: v.string(),
  }),
  v.object({
    kind: v.literal('moved-to-trash'),
    collection: collectionValidator,
    key: v.string(),
  }),
  v.object({
    kind: v.literal('restored-from-trash'),
    collection: collectionValidator,
    key: v.string(),
  }),
  /** «Elimina per sempre»: the trash no longer holds its name, so it is here. */
  v.object({
    kind: v.literal('deleted-forever'),
    collection: collectionValidator,
    key: v.string(),
    title: v.string(),
  }),
  /** A media is named by its file. */
  v.object({ kind: v.literal('media-moved-to-trash'), fileName: v.string() }),
  v.object({
    kind: v.literal('media-restored-from-trash'),
    fileName: v.string(),
  }),
  v.object({ kind: v.literal('media-deleted-forever'), fileName: v.string() }),
  v.object({ kind: v.literal('signed-in') }),
  v.object({ kind: v.literal('session-revoked') }),
  v.object({
    kind: v.literal('all-sessions-revoked'),
    sessionCount: v.number(),
  }),
  v.object({
    kind: v.literal('rule-setting-changed'),
    rule: configurableRuleKeyValidator,
  }),
  v.object({ kind: v.literal('reserved-term-added') }),
  v.object({ kind: v.literal('reserved-term-removed') }),
)

export const ACTIVITY_TABLES = {
  activity: defineTable({
    at: v.number(),
    entry: activityEntryValidator,
  }).index('by_at', ['at']),
}
