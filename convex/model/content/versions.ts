import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { toFieldChanges } from '../publishing/diff'
import { toDocumentTitle } from '../publishing/title'
import { toInitialSnapshot } from './initialsnapshot'
import type { DocumentRef, Snapshot } from './snapshot'
import { toSnapshotFromStored } from './storedsnapshot'

/**
 * Versions: immutable snapshots of a document, written only by publish. A
 * document's first publish also writes its initial version, the document as
 * it was before (S-D9), so Cronologia shows what the first publish changed.
 * For a note, project or tappa the owner created, that version is empty:
 * restoring it empties the draft, which the rules then keep from going out,
 * so the document leaves the site by being deleted, not restored.
 */

/** Documents one run of `addMissingInitialVersions` reads: far more than the site has. */
const MAX_DOCUMENTS_MIGRATED = 1000

export async function writeVersion(
  ctx: MutationCtx,
  snapshot: Snapshot,
  now: number,
) {
  const isFirst = (await readOldestVersion(ctx, snapshot)) === null
  const hasInitial = isFirst && (await writeInitialVersion(ctx, snapshot, now))
  const versionId = await ctx.db.insert('versions', {
    collection: snapshot.collection,
    key: snapshot.key,
    snapshot,
    createdAt: now,
  })
  await recordVersionedDocument(ctx, snapshot, now, hasInitial ? 2 : 1)
  return versionId
}

/**
 * Migration: gives every document published before the initial version
 * existed its initial version, just older than its first one. A document
 * whose oldest version is initial, or the same as the initial state, is left
 * as it is, so a second run adds nothing.
 */
export async function addMissingInitialVersions(
  ctx: MutationCtx,
): Promise<{ added: number }> {
  const documents = await ctx.db
    .query('versionedDocuments')
    .take(MAX_DOCUMENTS_MIGRATED + 1)
  if (documents.length > MAX_DOCUMENTS_MIGRATED) {
    throw new Error(`More than ${String(MAX_DOCUMENTS_MIGRATED)} documents`)
  }
  let added = 0
  for (const versioned of documents) {
    const oldest = await readOldestVersion(ctx, versioned)
    if (oldest === null || oldest.isInitial === true) {
      continue
    }
    const first = toSnapshotFromStored(oldest.snapshot)
    if (await writeInitialVersion(ctx, first, oldest.createdAt)) {
      await ctx.db.patch(versioned._id, {
        versionCount: versioned.versionCount + 1,
      })
      added += 1
    }
  }
  return { added }
}

/**
 * Writes the document as it was before `first`, a moment older than it, and
 * says whether it did: nothing is written when the two show the same.
 */
async function writeInitialVersion(
  ctx: MutationCtx,
  first: Snapshot,
  firstCreatedAt: number,
): Promise<boolean> {
  const initial = toInitialSnapshot(first)
  if (toFieldChanges(initial, first).length === 0) {
    return false
  }
  await ctx.db.insert('versions', {
    collection: initial.collection,
    key: initial.key,
    snapshot: initial,
    createdAt: firstCreatedAt - 1,
    isInitial: true,
  })
  return true
}

function readOldestVersion(ctx: QueryCtx, { collection, key }: DocumentRef) {
  return ctx.db
    .query('versions')
    .withIndex('by_collection_and_key_and_created_at', (query) =>
      query.eq('collection', collection).eq('key', key),
    )
    .first()
}

/** Keeps the light row Cronologia lists documents from (one per document). */
async function recordVersionedDocument(
  ctx: MutationCtx,
  snapshot: Snapshot,
  now: number,
  addedCount: number,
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
      versionCount: addedCount,
      ...fields,
    })
    return
  }
  await ctx.db.patch(row._id, {
    versionCount: row.versionCount + addedCount,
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
