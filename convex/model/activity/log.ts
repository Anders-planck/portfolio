import { type Infer, v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { readDraftSnapshot } from '../content/drafts'
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { toDocumentTitle, toFixedTitle } from '../publishing/title'
import { activityEntryValidator } from './tables'

export type ActivityEntry = Infer<typeof activityEntryValidator>

export const activityRowValidator = v.object({
  at: v.number(),
  entry: activityEntryValidator,
  /** What the CMS calls the document of the event, when it is still known. */
  title: v.optional(v.string()),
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
  return Promise.all(
    rows.map(async ({ at, entry }) => {
      const title = await readEntryTitle(ctx, entry)
      return { at, entry, ...(title === null ? {} : { title }) }
    }),
  )
}

/** A project or note that never had a version has no name to look up. */
async function readEntryTitle(
  ctx: QueryCtx,
  entry: ActivityEntry,
): Promise<string | null> {
  if (!('key' in entry)) {
    return null
  }
  if (entry.kind === 'deleted-forever') {
    return entry.title
  }
  const { collection, key } = entry
  const fixed = toFixedTitle(collection, key)
  if (fixed !== null) {
    return fixed
  }
  // The draft holds the name the CMS shows now; once deleted the trash keeps
  // it. Deleted for good, the earlier rows say the kind and key.
  const draft = await readDraftSnapshot(ctx, { collection, key })
  if (draft !== null) {
    return toDocumentTitle(draft)
  }
  const trashed = await ctx.db
    .query('trash')
    .withIndex('by_collection_and_key', (query) =>
      query.eq('collection', collection).eq('key', key),
    )
    .order('desc')
    .first()
  return trashed === null
    ? null
    : toDocumentTitle(toSnapshotFromStored(trashed.snapshot))
}
