import { v } from 'convex/values'

import { mutation, query } from './_generated/server'
import { requireOwner } from './model/owner'
import {
  listOwnerSessions,
  ownerSessionValidator,
  revokeAllOwnerSessions,
  revokeOwnerSession,
} from './model/sessions'

/**
 * The owner's sessions (ADR 0005), listed and revoked in the CMS screen
 * "Accessi".
 */

export const listSessions = query({
  args: {},
  returns: v.array(ownerSessionValidator),
  handler: async (ctx) => {
    const owner = await requireOwner(ctx)
    return listOwnerSessions(ctx, owner)
  },
})

export const revokeSession = mutation({
  args: { sessionId: v.string() },
  returns: v.null(),
  handler: async (ctx, { sessionId }) => {
    const owner = await requireOwner(ctx)
    await revokeOwnerSession(ctx, owner, sessionId, Date.now())
    return null
  },
})

export const revokeAllSessions = mutation({
  args: {},
  returns: v.object({ revokedCount: v.number() }),
  handler: async (ctx) => {
    const owner = await requireOwner(ctx)
    return {
      revokedCount: await revokeAllOwnerSessions(ctx, owner, Date.now()),
    }
  },
})
