import { v } from 'convex/values'

import { query } from './_generated/server'
import { activityRowValidator, readLatestActivity } from './model/activity/log'
import { requireOwner } from './model/owner'

/** Attività: the log of what happened to the site and to the owner's access. */
export const listActivity = query({
  args: {},
  returns: v.array(activityRowValidator),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readLatestActivity(ctx)
  },
})
