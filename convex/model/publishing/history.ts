import { type Infer, v } from 'convex/values'

import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { recordActivity } from '../activity/log'
import { readDraftSnapshot } from '../content/drafts'
import { localeValidator } from '../content/locales'
import { findPublishedPointer } from '../content/pointers'
import { collectionValidator, type DocumentRef } from '../content/snapshot'
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { fieldChangeValidator, toFieldChanges } from './diff'
import { toDroppedLocales } from './droplocales'
import { restoreDraftFromSnapshot } from './restoredraft'
import { toFixedTitle } from './title'

/**
 * Version history (story 44): every document that was ever published, its
 * versions with what each changed, and restoring one into the draft.
 */

/** Versions of one document one read lists, newest first. */
export const MAX_VERSIONS_LISTED = 50
/** The most versions one read may be asked to list. */
export const MAX_VERSIONS_ASKED = 500
/** Documents one read of Cronologia lists (the light rows, newest first). */
const MAX_DOCUMENTS_LISTED = 100
/** Releases one read scans to name the release a version went out in. */
const MAX_RELEASES_SCANNED = 200

export const versionedDocumentValidator = v.object({
  collection: collectionValidator,
  key: v.string(),
  title: v.string(),
  versionCount: v.number(),
  lastVersionAt: v.number(),
})

export const versionEntryValidator = v.object({
  versionId: v.id('versions'),
  createdAt: v.number(),
  /**
   * A publish made it; it is the document before its first publish; or only
   * a scheduled publish that failed carried it, so it never went online.
   */
  kind: v.union(
    v.literal('published'),
    v.literal('initial'),
    v.literal('never-online'),
  ),
  /** The release note of the publish that made it, if one is on record. */
  note: v.union(v.string(), v.null()),
  isLive: v.boolean(),
  /** Fields it changed against the version before it (all, for the first). */
  changeCount: v.number(),
})
export type VersionEntry = Infer<typeof versionEntryValidator>

export const versionDetailValidator = v.union(
  v.object({ kind: v.literal('not-found') }),
  v.object({
    kind: v.literal('found'),
    collection: collectionValidator,
    key: v.string(),
    /** What this version changed against the one before it. */
    changesFromPrevious: v.array(fieldChangeValidator),
    /** What restoring it would change in the draft; null when there is none. */
    changesToDraft: v.union(v.array(fieldChangeValidator), v.null()),
    /** The draft's locales that restoring would delete (the version has none). */
    droppedLocales: v.array(localeValidator),
  }),
)

export const restoreOutcomeValidator = v.union(
  v.object({ kind: v.literal('restored') }),
  v.object({ kind: v.literal('not-found') }),
)
export type RestoreOutcome = Infer<typeof restoreOutcomeValidator>

export const versionedDocumentsValidator = v.object({
  documents: v.array(versionedDocumentValidator),
  /** The scan stopped at the newest versions: older documents are not listed. */
  isTruncated: v.boolean(),
})

/** Documents that have history, the most recently published first. */
export async function readVersionedDocuments(
  ctx: QueryCtx,
): Promise<Infer<typeof versionedDocumentsValidator>> {
  const rows = await ctx.db
    .query('versionedDocuments')
    .withIndex('by_last_version_at')
    .order('desc')
    .take(MAX_DOCUMENTS_LISTED + 1)
  return {
    documents: rows
      .slice(0, MAX_DOCUMENTS_LISTED)
      .map(({ collection, key, title, versionCount, lastVersionAt }) => ({
        collection,
        key,
        // Rows written before the fixed names still store the key.
        title: toFixedTitle(collection, key) ?? title,
        versionCount,
        lastVersionAt,
      })),
    isTruncated: rows.length > MAX_DOCUMENTS_LISTED,
  }
}

export const versionListValidator = v.object({
  versions: v.array(versionEntryValidator),
  /** There are older versions than the ones listed. */
  hasMore: v.boolean(),
})

/**
 * One document's newest `limit` versions, newest first. One more is read
 * only to diff the oldest listed against its real predecessor.
 */
export async function readDocumentVersions(
  ctx: QueryCtx,
  ref: DocumentRef,
  limit: number = MAX_VERSIONS_LISTED,
): Promise<Infer<typeof versionListValidator>> {
  const read = await readVersionsOf(ctx, ref, limit + 1)
  const versions = read.slice(0, limit)
  const pointer = await findPublishedPointer(ctx, ref)
  const { notes, neverOnline } = await readReleasesByVersion(ctx)
  const entries = versions.map((version, index): VersionEntry => {
    const previous = read[index + 1] ?? null
    return {
      versionId: version._id,
      createdAt: version.createdAt,
      kind: toVersionKind(version, neverOnline),
      note: notes.get(version._id) ?? null,
      isLive: pointer?.versionId === version._id,
      changeCount: toFieldChanges(
        previous === null ? null : toSnapshotFromStored(previous.snapshot),
        toSnapshotFromStored(version.snapshot),
      ).length,
    }
  })
  return { versions: entries, hasMore: read.length > limit }
}

/** What a version changed, and what restoring it would change in the draft. */
export async function readVersionDetail(
  ctx: QueryCtx,
  versionId: Id<'versions'>,
): Promise<Infer<typeof versionDetailValidator>> {
  const version = await ctx.db.get(versionId)
  if (version === null) {
    return { kind: 'not-found' }
  }
  const { collection, key } = version
  const previous = await readVersionBefore(ctx, version)
  const snapshot = toSnapshotFromStored(version.snapshot)
  const draft = await readDraftSnapshot(ctx, { collection, key })
  return {
    kind: 'found',
    collection,
    key,
    changesFromPrevious: toFieldChanges(
      previous === null ? null : toSnapshotFromStored(previous.snapshot),
      snapshot,
    ),
    changesToDraft: draft === null ? null : toFieldChanges(draft, snapshot),
    droppedLocales: draft === null ? [] : toDroppedLocales(draft, snapshot),
  }
}

/**
 * Makes the document's draft exactly this version. Nothing goes live: the
 * restored draft shows in Pubblica like any edit. Restoring twice leaves the
 * draft as the first restore did (DATA-06).
 */
export async function restoreVersion(
  ctx: MutationCtx,
  versionId: Id<'versions'>,
  now: number,
): Promise<RestoreOutcome> {
  const version = await ctx.db.get(versionId)
  if (version === null) {
    return { kind: 'not-found' }
  }
  const { collection, key } = version
  await restoreDraftFromSnapshot(
    ctx,
    toSnapshotFromStored(version.snapshot),
    now,
  )
  await recordActivity(ctx, { kind: 'version-restored', collection, key }, now)
  return { kind: 'restored' }
}

/** The version of the same document made just before this one, if any. */
function readVersionBefore(ctx: QueryCtx, version: Doc<'versions'>) {
  return ctx.db
    .query('versions')
    .withIndex('by_collection_and_key_and_created_at', (query) =>
      query
        .eq('collection', version.collection)
        .eq('key', version.key)
        .lt('createdAt', version.createdAt),
    )
    .order('desc')
    .first()
}

function readVersionsOf(
  ctx: QueryCtx,
  { collection, key }: DocumentRef,
  count: number,
) {
  return ctx.db
    .query('versions')
    .withIndex('by_collection_and_key_and_created_at', (query) =>
      query.eq('collection', collection).eq('key', key),
    )
    .order('desc')
    .take(count)
}

function toVersionKind(
  version: Doc<'versions'>,
  neverOnline: ReadonlySet<Id<'versions'>>,
): VersionEntry['kind'] {
  if (version.isInitial === true) {
    return 'initial'
  }
  return neverOnline.has(version._id) ? 'never-online' : 'published'
}

/**
 * What the scanned releases say of each version: the note of the publish it
 * went out in (rollbacks restate old versions), and the versions only failed
 * scheduled publishes carried.
 */
async function readReleasesByVersion(ctx: QueryCtx) {
  const releases = await ctx.db
    .query('releases')
    .order('desc')
    .take(MAX_RELEASES_SCANNED)
  const notes = new Map<Id<'versions'>, string>()
  const published = new Set<Id<'versions'>>()
  const failed = new Set<Id<'versions'>>()
  for (const release of releases) {
    if (release.status === 'failed') {
      release.versionIds.forEach((versionId) => failed.add(versionId))
    }
    if (release.status !== 'published') {
      continue
    }
    release.versionIds.forEach((versionId) => published.add(versionId))
    if (release.rolledBackFrom === undefined) {
      for (const versionId of release.versionIds) {
        notes.set(versionId, release.note)
      }
    }
  }
  const neverOnline = new Set(
    [...failed].filter((versionId) => !published.has(versionId)),
  )
  return { notes, neverOnline }
}
