import { v } from 'convex/values'

import { query } from './_generated/server'
import { requireOwner } from './model/owner'
import { overviewValidator, readOverview } from './model/publishing/overview'
import { readMenuCounts } from './model/publishing/pending'

/** Panoramica: the state of the site in one read (resolution 15). */
export const getOverview = query({
  args: {},
  returns: overviewValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readOverview(ctx, Date.now())
  },
})

/** The counts of the CMS menu; `pendingCount` also drives the drafts notice. */
export const getMenuCounts = query({
  args: {},
  returns: v.object({
    projectCount: v.number(),
    noteCount: v.number(),
    pendingCount: v.number(),
  }),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readMenuCounts(ctx)
  },
})
