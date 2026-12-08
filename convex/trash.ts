import { v } from 'convex/values'

import { mutation, query } from './_generated/server'
import { requireOwner } from './model/owner'
import {
  readTrash,
  restoreFromTrash,
  trashEntryValidator,
  trashRestoreOutcomeValidator,
} from './model/trash/restore'

/** Cestino: deleted drafts, kept whole until the owner brings them back. */

export const listTrash = query({
  args: {},
  returns: v.array(trashEntryValidator),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readTrash(ctx)
  },
})

/** Puts a trashed draft back as a draft; nothing goes live. */
export const restore = mutation({
  args: { trashId: v.id('trash') },
  returns: trashRestoreOutcomeValidator,
  handler: async (ctx, { trashId }) => {
    await requireOwner(ctx)
    return restoreFromTrash(ctx, trashId, Date.now())
  },
})
