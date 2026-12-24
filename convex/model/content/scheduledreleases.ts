import type { Doc } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'

/** Scheduled releases waiting at once; a handful in practice. */
const MAX_SCHEDULED_RELEASES = 100

type ScheduledRelease = Extract<Doc<'releases'>, { status: 'scheduled' }>

/** The releases waiting to go live, of any document. */
export async function readScheduledReleases(
  ctx: QueryCtx,
): Promise<ScheduledRelease[]> {
  const releases = await ctx.db
    .query('releases')
    .withIndex('by_status', (query) => query.eq('status', 'scheduled'))
    .take(MAX_SCHEDULED_RELEASES)
  return releases.filter(
    (release): release is ScheduledRelease => release.status === 'scheduled',
  )
}
