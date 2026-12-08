import { v } from 'convex/values'

import { mutation, query } from './_generated/server'
import { documentRefValidator } from './model/content/snapshot'
import { requireOwner } from './model/owner'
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
