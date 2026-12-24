import { type Infer, v } from 'convex/values'

import { internal } from '../../_generated/api'
import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import type { StaleMedia } from '../content/releasefailure'
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { readVersions } from '../content/versions'
import { findMediaReferences } from './references'
import { replacingFileValidator } from './tables'

/**
 * «Sostituisci il file» as a change of its own (README "Delete and
 * replace"). The media row holds the live file and, while one waits, the
 * replacing file: its draft. Publishing a media swaps them and the release
 * records both files, so a rollback finds the file each release made live.
 */

export type MediaFile = Infer<typeof replacingFileValidator>

export const mediaFileChangeValidator = v.object({
  mediaId: v.id('media'),
  from: replacingFileValidator,
  to: replacingFileValidator,
})
export type MediaFileChange = Infer<typeof mediaFileChangeValidator>

/** A replaced file chosen in Pubblica, at the file the owner reviewed. */
export const reviewedMediaValidator = v.object({
  mediaId: v.id('media'),
  objectKey: v.string(),
})
export type ReviewedMedia = Infer<typeof reviewedMediaValidator>

/** Releases read at once; a portfolio makes a few a week. */
const MAX_RELEASES = 1000
/** Files one release names: two for each media it swapped. */
const MAX_RELEASE_FILES = 2 * 500

export function toLiveFile({
  objectKey,
  fileName,
  mime,
  bytes,
  widthPx,
  heightPx,
}: Doc<'media'>): MediaFile {
  return { objectKey, fileName, mime, bytes, widthPx, heightPx }
}

/**
 * The changes a selection makes, or null when one of the files is no longer
 * the one reviewed (replaced again, published, deleted): stale.
 */
export async function readMediaChanges(
  ctx: QueryCtx,
  reviewed: readonly ReviewedMedia[],
): Promise<MediaFileChange[] | null> {
  const changes: MediaFileChange[] = []
  for (const { mediaId, objectKey } of reviewed) {
    const media = await ctx.db.get(mediaId)
    const to = media?.replacement
    if (
      media === null ||
      media.deletedAt !== undefined ||
      to?.objectKey !== objectKey
    ) {
      return null
    }
    changes.push({ mediaId, from: toLiveFile(media), to })
  }
  return changes
}

/**
 * The scheduled changes that can no longer go live: a newer publish swapped
 * the file (or the media is deleted for good), or the media is in the Cestino.
 */
export async function findStaleMedia(
  ctx: QueryCtx,
  changes: readonly MediaFileChange[],
): Promise<StaleMedia[]> {
  const stale: StaleMedia[] = []
  for (const { mediaId, from } of changes) {
    const media = await ctx.db.get(mediaId)
    if (media?.objectKey !== from.objectKey) {
      stale.push({ mediaId, isTrashed: false })
    } else if (media.deletedAt !== undefined) {
      stale.push({ mediaId, isTrashed: true })
    }
  }
  return stale
}

/**
 * Makes each change's file live. The draft is cleared only when it is the
 * file that went live. Every media is still there: in the same transaction
 * a publish now builds the changes from it, and a scheduled one has run
 * `findStaleMedia`.
 */
export async function applyMediaChanges(
  ctx: MutationCtx,
  changes: readonly MediaFileChange[],
) {
  for (const { mediaId, to } of changes) {
    const media = await ctx.db.get(mediaId)
    if (media === null) {
      throw new Error(`Media ${mediaId} is gone: read it before applying`)
    }
    await ctx.db.patch(mediaId, {
      ...to,
      ...(media.replacement?.objectKey === to.objectKey
        ? { replacement: undefined }
        : {}),
    })
  }
}

/**
 * Puts back the file each media had right after `target`: the `from` of the
 * first later release that changed it. The file live now becomes the draft
 * again, unless a newer one waits (a rollback leaves drafts as they are).
 */
export async function restoreMediaFiles(
  ctx: MutationCtx,
  target: Doc<'releases'> & { publishedAt: number },
): Promise<MediaFileChange[]> {
  // In the index, releases of the same millisecond follow creation order.
  const fromTarget = await ctx.db
    .query('releases')
    .withIndex('by_status_and_published_at', (query) =>
      query.eq('status', 'published').gte('publishedAt', target.publishedAt),
    )
    .take(MAX_RELEASES)
  const later = fromTarget.slice(
    fromTarget.findIndex((release) => release._id === target._id) + 1,
  )
  const fileThen = new Map<Id<'media'>, MediaFile>()
  for (const release of later) {
    for (const { mediaId, from } of release.mediaFiles ?? []) {
      if (!fileThen.has(mediaId)) {
        fileThen.set(mediaId, from)
      }
    }
  }
  const restored: MediaFileChange[] = []
  for (const [mediaId, file] of fileThen) {
    const media = await ctx.db.get(mediaId)
    if (media === null || media.objectKey === file.objectKey) {
      continue
    }
    const live = toLiveFile(media)
    restored.push({ mediaId, from: live, to: file })
    // A newer file stays the draft; one that just went live does not.
    const draft = media.replacement ?? live
    await ctx.db.patch(mediaId, {
      ...file,
      replacement: draft.objectKey === file.objectKey ? undefined : draft,
    })
  }
  return restored
}

/** Records the files a release swapped (`releaseFiles`). */
export async function recordReleaseFiles(
  ctx: MutationCtx,
  releaseId: Id<'releases'>,
  changes: readonly MediaFileChange[],
) {
  for (const { mediaId, from, to } of changes) {
    for (const { objectKey } of [from, to]) {
      await ctx.db.insert('releaseFiles', { releaseId, mediaId, objectKey })
    }
  }
}

/**
 * Forgets the files a release named (it failed, or it is recorded again);
 * the caller drops the keys, once nothing else names them.
 */
export async function forgetReleaseFiles(
  ctx: MutationCtx,
  releaseId: Id<'releases'>,
): Promise<Set<string>> {
  const rows = await ctx.db
    .query('releaseFiles')
    .withIndex('by_release_id', (query) => query.eq('releaseId', releaseId))
    .take(MAX_RELEASE_FILES)
  for (const row of rows) {
    await ctx.db.delete(row._id)
  }
  return new Set(rows.map((row) => row.objectKey))
}

/** Drops each stored object of `keys` that nothing uses any more. */
export async function dropStoredFiles(
  ctx: MutationCtx,
  keys: Iterable<string>,
) {
  for (const objectKey of keys) {
    await dropStoredFile(ctx, objectKey)
  }
}

/** Deletes a stored object nothing uses any more (`isStoredFileInUse`). */
export async function dropStoredFile(ctx: MutationCtx, objectKey: string) {
  if (await isStoredFileInUse(ctx, objectKey)) {
    return
  }
  await ctx.scheduler.runAfter(0, internal.media.deleteStoredFile, {
    objectKey,
  })
}

/**
 * Whether a stored object is still wanted: a media shows it or waits with
 * it, or a release (scheduled, or in Cronologia for «Torna qui») names it.
 */
export async function isStoredFileInUse(ctx: QueryCtx, objectKey: string) {
  const [live, waiting, released] = await Promise.all([
    ctx.db
      .query('media')
      .withIndex('by_object_key', (query) => query.eq('objectKey', objectKey))
      .first(),
    ctx.db
      .query('media')
      .withIndex('by_replacement', (query) =>
        query.eq('replacement.objectKey', objectKey),
      )
      .first(),
    ctx.db
      .query('releaseFiles')
      .withIndex('by_object_key', (query) => query.eq('objectKey', objectKey))
      .first(),
  ])
  return live !== null || waiting !== null || released !== null
}

/**
 * Whether a release in Cronologia shows this media or swapped its file:
 * «Torna qui» to it would want the media back. Only the newest
 * `MAX_RELEASES` (1000) releases are read for the documents they show: a
 * media shown only by an older one is not found.
 */
export async function isMediaInHistory(ctx: QueryCtx, mediaId: Id<'media'>) {
  const swapped = await ctx.db
    .query('releaseFiles')
    .withIndex('by_media_id', (query) => query.eq('mediaId', mediaId))
    .first()
  if (swapped !== null) {
    return true
  }
  // The newest first: past the bound, the oldest releases are not read.
  const releases = await ctx.db
    .query('releases')
    .order('desc')
    .take(MAX_RELEASES)
  const versionIds = new Set(
    releases.flatMap((release) =>
      release.status === 'published' ? release.liveVersionIds : [],
    ),
  )
  const versions = await readVersions(ctx, [...versionIds])
  return versions.some((version) =>
    findMediaReferences(toSnapshotFromStored(version.snapshot)).some(
      (reference) => reference.mediaId === mediaId,
    ),
  )
}
