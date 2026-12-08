import { type Infer, v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { activityEntryValidator } from './tables'

export type ActivityEntry = Infer<typeof activityEntryValidator>

export const activityRowValidator = v.object({
  at: v.number(),
  entry: activityEntryValidator,
})

/** What one read of the log lists: the latest events. */
export const ACTIVITY_PAGE_SIZE = 100

/** Appends an event; call it in the transaction that makes the event happen. */
export async function recordActivity(
  ctx: MutationCtx,
  entry: ActivityEntry,
  now: number,
) {
  await ctx.db.insert('activity', { at: now, entry })
}

/** The latest events, newest first. */
export async function readLatestActivity(ctx: QueryCtx) {
  const rows = await ctx.db
    .query('activity')
    .withIndex('by_at')
    .order('desc')
    .take(ACTIVITY_PAGE_SIZE)
  return rows.map(({ at, entry }) => ({ at, entry }))
}
