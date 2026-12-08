import { v } from 'convex/values'

import { mutation, query } from './_generated/server'
import { documentRefValidator } from './model/content/snapshot'
import { requireOwner } from './model/owner'
import {
  readDocumentVersions,
  readVersionDetail,
  readVersionedDocuments,
  restoreOutcomeValidator,
  restoreVersion,
  versionDetailValidator,
  versionedDocumentValidator,
  versionEntryValidator,
} from './model/publishing/history'

/**
 * Cronologia: the version history of each published document, with diffs,
 * and restoring a version into the draft (story 44). Past versions are never
 * changed (ADR 0003); a restore only writes the draft.
 */

export const listDocuments = query({
  args: {},
  returns: v.array(versionedDocumentValidator),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readVersionedDocuments(ctx)
  },
})

export const listVersions = query({
  args: documentRefValidator.fields,
  returns: v.array(versionEntryValidator),
  handler: async (ctx, ref) => {
    await requireOwner(ctx)
    return readDocumentVersions(ctx, ref)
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
