import { type Infer, v } from 'convex/values'

import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { recordActivity } from '../activity/log'
import { readDraftSnapshot } from '../content/drafts'
import { findPublishedPointer } from '../content/pointers'
import {
  collectionValidator,
  type DocumentRef,
  toSnapshotFromStored,
} from '../content/snapshot'
import { fieldChangeValidator, toFieldChanges } from './diff'
import { restoreDraftFromSnapshot } from './restoredraft'
import { toDocumentTitle } from './title'

/**
 * Version history (story 44): every document that was ever published, its
 * versions with what each changed, and restoring one into the draft.
 */

/** Versions of one document one read lists, newest first. */
export const MAX_VERSIONS_LISTED = 50
/** Versions one read scans to find the documents that have history. */
const MAX_VERSIONS_SCANNED = 1000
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
  const scanned = await ctx.db
    .query('versions')
    .order('desc')
    .take(MAX_VERSIONS_SCANNED + 1)
  const versions = scanned.slice(0, MAX_VERSIONS_SCANNED)
  const latest = new Map<string, { version: Doc<'versions'>; count: number }>()
  for (const version of versions) {
    const path = `${version.collection}/${version.key}`
    const seen = latest.get(path)
    latest.set(path, {
      version:
        seen === undefined || seen.version.createdAt <= version.createdAt
          ? version
          : seen.version,
      count: (seen?.count ?? 0) + 1,
    })
  }
  const documents = [...latest.values()]
    .map(({ version, count }) => ({
      collection: version.collection,
      key: version.key,
      title: toDocumentTitle(toSnapshotFromStored(version.snapshot)),
      versionCount: count,
      lastVersionAt: version.createdAt,
    }))
    .sort((first, second) => second.lastVersionAt - first.lastVersionAt)
  return { documents, isTruncated: scanned.length > MAX_VERSIONS_SCANNED }
}

/** One document's versions, newest first. */
export async function readDocumentVersions(
  ctx: QueryCtx,
  ref: DocumentRef,
): Promise<VersionEntry[]> {
  const versions = await readVersionsOf(ctx, ref)
  const pointer = await findPublishedPointer(ctx, ref)
  const notes = await readReleaseNotesByVersion(ctx)
  return versions.map((version, index) => {
    const previous = versions[index + 1] ?? null
    return {
      versionId: version._id,
      createdAt: version.createdAt,
      note: notes.get(version._id) ?? null,
      isLive: pointer?.versionId === version._id,
      changeCount: toFieldChanges(
        previous === null ? null : toSnapshotFromStored(previous.snapshot),
        toSnapshotFromStored(version.snapshot),
      ).length,
    }
  })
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
  const versions = await readVersionsOf(ctx, { collection, key })
  const index = versions.findIndex(({ _id }) => _id === versionId)
  const previous = index === -1 ? null : (versions[index + 1] ?? null)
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

function readVersionsOf(ctx: QueryCtx, { collection, key }: DocumentRef) {
  return ctx.db
    .query('versions')
    .withIndex('by_collection_and_key', (query) =>
      query.eq('collection', collection).eq('key', key),
    )
    .order('desc')
    .take(MAX_VERSIONS_LISTED)
}

/** The note of the publish each version went out in (rollbacks restate old versions). */
async function readReleaseNotesByVersion(ctx: QueryCtx) {
  const releases = await ctx.db
    .query('releases')
    .order('desc')
    .take(MAX_RELEASES_SCANNED)
  const notes = new Map<Id<'versions'>, string>()
  for (const release of releases) {
    if (
      release.status === 'published' &&
      release.rolledBackFrom === undefined
    ) {
      for (const versionId of release.versionIds) {
        notes.set(versionId, release.note)
      }
    }
  }
  return notes
}
