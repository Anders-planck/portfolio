import { v } from 'convex/values'

import { mutation, query } from './_generated/server'
import { requireOwner } from './model/owner'
import {
  deleteFromTrash,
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

/** «Elimina per sempre»: the entry leaves the trash with all its languages. */
export const deleteForever = mutation({
  args: { trashId: v.id('trash') },
  returns: v.union(
    v.object({ kind: v.literal('deleted') }),
    v.object({ kind: v.literal('not-found') }),
  ),
  handler: async (ctx, { trashId }) => {
    await requireOwner(ctx)
    return deleteFromTrash(ctx, trashId, Date.now())
  },
})
