import { v } from 'convex/values'

import { internal } from './_generated/api'
import { internalMutation, mutation, query } from './_generated/server'
import { documentRefValidator } from './model/content/snapshot'
import { addMissingInitialVersions } from './model/content/versions'
import { requireOwner } from './model/owner'
import {
  backfillTotalValidator,
  backfillVersionedDocumentsPage,
  DEFAULT_BACKFILL_PAGE_SIZE,
} from './model/publishing/backfill'
import {
  MAX_VERSIONS_ASKED,
  MAX_VERSIONS_LISTED,
  readDocumentVersions,
  readVersionDetail,
  readVersionedDocuments,
  restoreOutcomeValidator,
  restoreVersion,
  versionDetailValidator,
  versionedDocumentsValidator,
  versionListValidator,
} from './model/publishing/history'

/**
 * Cronologia: the version history of each published document, with diffs,
 * and restoring a version into the draft (story 44). Past versions are never
 * changed (ADR 0003); a restore only writes the draft.
 */

/** The limit the client asked for, kept within what one read may list. */
function toVersionLimit(limit: number | undefined) {
  return Math.min(Math.max(limit ?? MAX_VERSIONS_LISTED, 1), MAX_VERSIONS_ASKED)
}

/**
 * One-time backfill of Cronologia's document rows for versions written
 * before the table existed (run it once per deployment, see OWNER-STEPS.md):
 * `bunx convex run history:backfillVersionedDocuments`. It chains itself
 * page by page, and can be run again.
 */
export const backfillVersionedDocuments = internalMutation({
  args: {
    cursor: v.optional(v.string()),
    totals: v.optional(v.array(backfillTotalValidator)),
    pageSize: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, { cursor, totals, pageSize }) => {
    const size = pageSize ?? DEFAULT_BACKFILL_PAGE_SIZE
    const step = await backfillVersionedDocumentsPage(ctx, {
      cursor: cursor ?? null,
      totals: totals ?? [],
      pageSize: size,
    })
    if (step.kind === 'next') {
      await ctx.scheduler.runAfter(
        0,
        internal.history.backfillVersionedDocuments,
        { cursor: step.cursor, totals: step.totals, pageSize: size },
      )
    }
    return null
  },
})

/**
 * Gives every document published before S-D9 its initial version, so its
 * first publish can be undone too (once per deployment, see OWNER-STEPS.md):
 * `bunx convex run history:addInitialVersions`. Safe to run again.
 */
export const addInitialVersions = internalMutation({
  args: {},
  returns: v.object({ added: v.number() }),
  handler: (ctx) => addMissingInitialVersions(ctx),
})

export const listDocuments = query({
  args: {},
  returns: versionedDocumentsValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readVersionedDocuments(ctx)
  },
})

export const listVersions = query({
  args: {
    ...documentRefValidator.fields,
    /** How many of the newest versions to list; "load more" asks for more. */
    limit: v.optional(v.number()),
  },
  returns: versionListValidator,
  handler: async (ctx, { limit, ...ref }) => {
    await requireOwner(ctx)
    return readDocumentVersions(ctx, ref, toVersionLimit(limit))
  },
})

export const getVersionDetail = query({
  args: { versionId: v.id('versions') },
  returns: versionDetailValidator,
  handler: async (ctx, { versionId }) => {
    await requireOwner(ctx)
    return readVersionDetail(ctx, versionId)
  },
})

/** Replaces the document's draft with this version; it is published like any edit. */
export const restore = mutation({
  args: { versionId: v.id('versions') },
  returns: restoreOutcomeValidator,
  handler: async (ctx, { versionId }) => {
    await requireOwner(ctx)
    return restoreVersion(ctx, versionId, Date.now())
  },
})
