import { type Infer, v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { collectionValidator } from '../content/snapshot'
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { toDocumentTitle } from './title'

/**
 * Backfill of the `versionedDocuments` rows for versions written before the
 * table existed. It walks the versions oldest first, a page at a time, and
 * carries the totals of the documents seen so far from one page to the next
 * (a few hundred small entries at most). The last page writes each document's
 * row as absolute values, so a run can be repeated, and it corrects a row
 * that missed the older versions.
 */

export const DEFAULT_BACKFILL_PAGE_SIZE = 20

export const backfillTotalValidator = v.object({
  collection: collectionValidator,
  key: v.string(),
  title: v.string(),
  versionCount: v.number(),
  lastVersionAt: v.number(),
})
export type BackfillTotal = Infer<typeof backfillTotalValidator>

export type BackfillStep =
  { kind: 'next'; cursor: string; totals: BackfillTotal[] } | { kind: 'done' }

/** Reads one page of versions and either hands on or writes the rows. */
export async function backfillVersionedDocumentsPage(
  ctx: MutationCtx,
  {
    cursor,
    totals,
    pageSize,
  }: { cursor: string | null; totals: BackfillTotal[]; pageSize: number },
): Promise<BackfillStep> {
  const page = await ctx.db
    .query('versions')
    .order('asc')
    .paginate({ cursor, numItems: pageSize })
  const merged = new Map(
    totals.map((total) => [`${total.collection}/${total.key}`, total]),
  )
  for (const { snapshot: stored, createdAt } of page.page) {
    const snapshot = toSnapshotFromStored(stored)
    const id = `${snapshot.collection}/${snapshot.key}`
    const seen = merged.get(id)
    // Versions come in the order they were written: an initial version a
    // migration added comes last but is the oldest, and names nothing.
    const isNewest = seen === undefined || createdAt >= seen.lastVersionAt
    merged.set(id, {
      collection: snapshot.collection,
      key: snapshot.key,
      title: isNewest ? toDocumentTitle(snapshot) : seen.title,
      versionCount: (seen?.versionCount ?? 0) + 1,
      lastVersionAt: isNewest ? createdAt : seen.lastVersionAt,
    })
  }
  if (!page.isDone) {
    return {
      kind: 'next',
      cursor: page.continueCursor,
      totals: [...merged.values()],
    }
  }
  for (const total of merged.values()) {
    await writeRow(ctx, total)
  }
  return { kind: 'done' }
}

async function writeRow(ctx: MutationCtx, total: BackfillTotal) {
  const row = await ctx.db
    .query('versionedDocuments')
    .withIndex('by_collection_and_key', (query) =>
      query.eq('collection', total.collection).eq('key', total.key),
    )
    .unique()
  if (row === null) {
    await ctx.db.insert('versionedDocuments', total)
    return
  }
  await ctx.db.patch(row._id, total)
}
