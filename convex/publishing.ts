import { v } from 'convex/values'

import { query } from './_generated/server'
import { requireOwner } from './model/owner'
import {
  pendingChangesValidator,
  readPendingChanges,
} from './model/publishing/pending'
import {
  readReleaseList,
  releaseEntryValidator,
} from './model/publishing/releaselist'
import {
  readRollbackPreview,
  rollbackPreviewValidator,
} from './model/publishing/rollbackpreview'

/**
 * What Pubblica reads (resolution 15). Publishing itself is
 * `content.publish` and `content.rollback`; these only read, behind the
 * owner check (ADR 0005).
 */

/** Every draft that differs from what is live, field by field, with its rules. */
export const getPendingChanges = query({
  args: {},
  returns: pendingChangesValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readPendingChanges(ctx)
  },
})

/** The latest releases, newest first, scheduled and failed ones included. */
export const listReleases = query({
  args: {},
  returns: v.array(releaseEntryValidator),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readReleaseList(ctx)
  },
})

/** What rolling back to a release would do to each document. */
export const getRollbackPreview = query({
  args: { releaseId: v.id('releases') },
  returns: rollbackPreviewValidator,
  handler: async (ctx, { releaseId }) => {
    await requireOwner(ctx)
    return readRollbackPreview(ctx, releaseId)
  },
})
