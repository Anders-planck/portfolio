import { query } from './_generated/server'
import { requireOwner } from './model/owner'
import { overviewValidator, readOverview } from './model/publishing/overview'

/** Panoramica: the state of the site in one read (resolution 15). */
export const getOverview = query({
  args: {},
  returns: overviewValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readOverview(ctx, Date.now())
  },
})
