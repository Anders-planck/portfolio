import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { toDocumentTitle } from '../publishing/title'
import type { Snapshot } from './snapshot'

/** Versions: immutable snapshots of a document, written only by publish. */

export async function writeVersions(
  ctx: MutationCtx,
  snapshots: Snapshot[],
  now: number,
) {
  return Promise.all(
    snapshots.map(async (snapshot) => {
      const versionId = await ctx.db.insert('versions', {
        collection: snapshot.collection,
        key: snapshot.key,
        snapshot,
        createdAt: now,
      })
      await recordVersionedDocument(ctx, snapshot, now)
      return versionId
    }),
  )
}

/** Keeps the light row Cronologia lists documents from (one per document). */
async function recordVersionedDocument(
  ctx: MutationCtx,
  snapshot: Snapshot,
  now: number,
) {
  const { collection, key } = snapshot
  const row = await ctx.db
    .query('versionedDocuments')
    .withIndex('by_collection_and_key', (query) =>
      query.eq('collection', collection).eq('key', key),
    )
    .unique()
  const fields = { title: toDocumentTitle(snapshot), lastVersionAt: now }
  if (row === null) {
    await ctx.db.insert('versionedDocuments', {
      collection,
      key,
      versionCount: 1,
      ...fields,
    })
    return
  }
  await ctx.db.patch(row._id, {
    versionCount: row.versionCount + 1,
    ...fields,
  })
}

export async function readVersions(
  ctx: QueryCtx,
  versionIds: Id<'versions'>[],
): Promise<Doc<'versions'>[]> {
  return Promise.all(
    versionIds.map(async (versionId) => {
      const version = await ctx.db.get(versionId)
      if (version === null) {
        // Versions are immutable and never deleted; a release cannot lose one.
        throw new Error(`Missing version ${versionId}`)
      }
      return version
    }),
  )
}
