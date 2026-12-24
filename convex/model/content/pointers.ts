import { type Infer, v } from 'convex/values'

import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import type { Locale } from './locales'
import { recordRetiredAddresses } from './retiredaddresses'
import {
  type Collection,
  collectionValidator,
  type DocumentRef,
  type LocalizedDocument,
  type Snapshot,
  toDocumentPath,
  toLocalizedDocumentFromSnapshot,
} from './snapshot'
import { toSnapshotFromStored } from './storedsnapshot'
import { readVersions } from './versions'

/**
 * Published pointers: the live version of each document. The public site
 * reads only through them, so moving them is what makes a release live.
 */

/** Live documents the store keeps track of in one read; well above the site's size. */
const MAX_LIVE_DOCUMENTS = 1000

/** Which release a document's pointer came from when a release was scheduled. */
export const expectedPointerValidator = v.object({
  collection: collectionValidator,
  key: v.string(),
  releaseId: v.union(v.id('releases'), v.null()),
})

/** What the public site shows for a document in a locale, or null. */
export async function readPublishedDocument(
  ctx: QueryCtx,
  ref: DocumentRef,
  locale: Locale,
): Promise<LocalizedDocument | null> {
  const snapshot = await readPublishedSnapshot(ctx, ref)
  return snapshot === null
    ? null
    : toLocalizedDocumentFromSnapshot(snapshot, locale)
}

/** The live version of a document, all locales, or null if unpublished. */
export async function readPublishedSnapshot(
  ctx: QueryCtx,
  ref: DocumentRef,
): Promise<Snapshot | null> {
  const pointer = await findPublishedPointer(ctx, ref)
  return pointer === null ? null : readPointedSnapshot(ctx, pointer)
}

/** The live versions of every published document of a collection. */
export async function readPublishedSnapshotsOf(
  ctx: QueryCtx,
  collection: Collection,
): Promise<Snapshot[]> {
  const pointers = await ctx.db
    .query('publishedPointers')
    .withIndex('by_collection_and_key', (query) =>
      query.eq('collection', collection),
    )
    .take(MAX_LIVE_DOCUMENTS)
  return Promise.all(
    pointers.map((pointer) => readPointedSnapshot(ctx, pointer)),
  )
}

async function readPointedSnapshot(
  ctx: QueryCtx,
  pointer: Doc<'publishedPointers'>,
) {
  const version = await ctx.db.get(pointer.versionId)
  if (version === null) {
    // Versions are never deleted, so a pointer always names one.
    throw new Error(
      `Published pointer names a missing version ${pointer.versionId}`,
    )
  }
  return toSnapshotFromStored(version.snapshot)
}

/** Every live document as a snapshot (what Media counts as live usage). */
export async function readLiveSnapshots(ctx: QueryCtx): Promise<Snapshot[]> {
  const pointers = await readAllPointers(ctx)
  const versions = await readVersions(
    ctx,
    pointers.map((pointer) => pointer.versionId),
  )
  return versions.map((version) => toSnapshotFromStored(version.snapshot))
}

export function findPublishedPointer(
  ctx: QueryCtx,
  { collection, key }: DocumentRef,
) {
  return ctx.db
    .query('publishedPointers')
    .withIndex('by_collection_and_key', (query) =>
      query.eq('collection', collection).eq('key', key),
    )
    .unique()
}

/**
 * The live versions of the whole site once `versions` are made live too and
 * the `removed` documents are taken off.
 */
export async function readLiveVersionIdsAfter(
  ctx: QueryCtx,
  versions: Doc<'versions'>[],
  removed: readonly DocumentRef[] = [],
): Promise<Id<'versions'>[]> {
  const pointers = await readAllPointers(ctx)
  return [
    ...pointers
      .filter(
        (pointer) =>
          !hasVersionOf(versions, pointer) && !isAmong(removed, pointer),
      )
      .map((pointer) => pointer.versionId),
    ...versions.map((version) => version._id),
  ]
}

/** Points every document of the release at the release's version of it. */
export async function movePublishedPointers(
  ctx: MutationCtx,
  releaseId: Id<'releases'>,
  versions: Doc<'versions'>[],
) {
  for (const version of versions) {
    const { _id: versionId, collection, key } = version
    const pointer = await findPublishedPointer(ctx, { collection, key })
    if (pointer === null) {
      await ctx.db.insert('publishedPointers', {
        collection,
        key,
        versionId,
        releaseId,
      })
    } else {
      await retireAddressesOf(ctx, pointer, version)
      await ctx.db.patch(pointer._id, { versionId, releaseId })
    }
  }
}

/**
 * Makes exactly `liveVersionIds` the live site: their documents point at
 * them, and every other document is unpublished.
 */
export async function replaceLiveSite(
  ctx: MutationCtx,
  releaseId: Id<'releases'>,
  liveVersionIds: Id<'versions'>[],
) {
  const versions = await readVersions(ctx, liveVersionIds)
  const pointers = await readAllPointers(ctx)
  const unpublished = pointers.filter(
    (pointer) => !hasVersionOf(versions, pointer),
  )
  for (const pointer of unpublished) {
    await retireAddressesOf(ctx, pointer, null)
    await ctx.db.delete(pointer._id)
  }
  await movePublishedPointers(ctx, releaseId, versions)
}

/** Takes documents off the site: a deleted document that was still live. */
export async function unpublishDocuments(
  ctx: MutationCtx,
  removed: readonly DocumentRef[],
) {
  for (const ref of removed) {
    const pointer = await findPublishedPointer(ctx, ref)
    if (pointer !== null) {
      await retireAddressesOf(ctx, pointer, null)
      await ctx.db.delete(pointer._id)
    }
  }
}

async function retireAddressesOf(
  ctx: MutationCtx,
  { versionId }: Doc<'publishedPointers'>,
  after: Doc<'versions'> | null,
) {
  const before = await ctx.db.get(versionId)
  if (before !== null) {
    await recordRetiredAddresses(ctx, before, after)
  }
}

function isAmong(refs: readonly DocumentRef[], ref: DocumentRef) {
  return refs.some((other) => toDocumentPath(other) === toDocumentPath(ref))
}

function hasVersionOf(versions: Doc<'versions'>[], ref: DocumentRef) {
  return versions.some(
    (version) => toDocumentPath(version) === toDocumentPath(ref),
  )
}

/** Every published pointer: the whole live site, document by document. */
export async function readAllPointers(ctx: QueryCtx) {
  const pointers = await ctx.db
    .query('publishedPointers')
    .take(MAX_LIVE_DOCUMENTS + 1)
  if (pointers.length > MAX_LIVE_DOCUMENTS) {
    throw new Error(`More than ${String(MAX_LIVE_DOCUMENTS)} live documents`)
  }
  return pointers
}

/** Each document's live release now: what a scheduled release expects. */
export async function readCurrentPointers(
  ctx: QueryCtx,
  selection: DocumentRef[],
) {
  return Promise.all(
    selection.map(async ({ collection, key }) => {
      const pointer = await findPublishedPointer(ctx, { collection, key })
      return { collection, key, releaseId: pointer?.releaseId ?? null }
    }),
  )
}

/** The documents published or rolled back since a release was scheduled. */
export async function findMovedPointers(
  ctx: QueryCtx,
  expectedPointers: Infer<typeof expectedPointerValidator>[],
): Promise<DocumentRef[]> {
  const current = await readCurrentPointers(ctx, expectedPointers)
  return current
    .filter(
      (pointer, index) =>
        pointer.releaseId !== expectedPointers[index]?.releaseId,
    )
    .map(({ collection, key }) => ({ collection, key }))
}
