import { type Infer, v } from 'convex/values'

import { internal } from '../../_generated/api'
import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { recordActivity } from '../activity/log'
import { readAltRecords } from './alts'
import { toMediaKindFromMime } from './files'
import { MAX_MEDIA, type replacingFileValidator } from './tables'
import { readMediaUsages } from './usage'

/**
 * «Elimina» and «Sostituisci il file» of a media (README "Delete and
 * replace"). A deleted media stays in its row, marked, with its alts: the
 * Cestino lists it and a restore clears the mark. A replacing file waits on
 * the row until the next publish, so the site keeps the old one till then.
 */

export const mediaDeleteOutcomeValidator = v.union(
  v.object({ kind: v.literal('deleted') }),
  /** Something uses it: the owner removes it there first. */
  v.object({ kind: v.literal('in-use') }),
  v.object({ kind: v.literal('not-found') }),
)
export type MediaDeleteOutcome = Infer<typeof mediaDeleteOutcomeValidator>

export async function deleteUnusedMedia(
  ctx: MutationCtx,
  mediaId: Id<'media'>,
  now: number,
): Promise<MediaDeleteOutcome> {
  const media = await ctx.db.get(mediaId)
  if (media === null || media.deletedAt !== undefined) {
    return { kind: 'not-found' }
  }
  if ((await readMediaUsages(ctx)).has(mediaId)) {
    return { kind: 'in-use' }
  }
  await ctx.db.patch(mediaId, { deletedAt: now })
  await recordActivity(
    ctx,
    { kind: 'media-moved-to-trash', fileName: media.fileName },
    now,
  )
  return { kind: 'deleted' }
}

export async function restoreDeletedMedia(
  ctx: MutationCtx,
  mediaId: Id<'media'>,
  now: number,
): Promise<{ kind: 'restored' } | { kind: 'not-found' }> {
  const media = await ctx.db.get(mediaId)
  if (media?.deletedAt === undefined) {
    return { kind: 'not-found' }
  }
  await ctx.db.patch(mediaId, { deletedAt: undefined })
  await recordActivity(
    ctx,
    { kind: 'media-restored-from-trash', fileName: media.fileName },
    now,
  )
  return { kind: 'restored' }
}

/**
 * «Elimina per sempre» of a media in the Cestino: its alts, its row and its
 * stored files (a waiting replacement too) go. Asked again whether anything
 * uses it: a note restored from the Cestino can name it again.
 */
export async function deleteTrashedMedia(
  ctx: MutationCtx,
  mediaId: Id<'media'>,
  now: number,
): Promise<MediaDeleteOutcome> {
  const media = await ctx.db.get(mediaId)
  if (media?.deletedAt === undefined) {
    return { kind: 'not-found' }
  }
  if ((await readMediaUsages(ctx)).has(mediaId)) {
    return { kind: 'in-use' }
  }
  for (const alt of await readAltRecords(ctx, mediaId)) {
    await ctx.db.delete(alt._id)
  }
  await ctx.db.delete(mediaId)
  for (const file of [media, media.replacement]) {
    if (file !== undefined) {
      await dropStoredFile(ctx, file.objectKey)
    }
  }
  await recordActivity(
    ctx,
    { kind: 'media-deleted-forever', fileName: media.fileName },
    now,
  )
  return { kind: 'deleted' }
}

/** The media in the Cestino, latest deletion first. */
export async function readDeletedMedia(ctx: QueryCtx) {
  const rows = await ctx.db
    .query('media')
    .withIndex('by_deleted_at', (query) => query.gt('deletedAt', 0))
    .order('desc')
    .take(MAX_MEDIA)
  return rows.flatMap(({ deletedAt, ...media }) =>
    deletedAt === undefined ? [] : [{ ...media, deletedAt }],
  )
}

type ReplacingFile = Infer<typeof replacingFileValidator>

/** The file the media shows: the replacing one while it waits. */
export function toShownFile(media: Doc<'media'>) {
  return media.replacement ?? media
}

/**
 * Puts an uploaded file on the media, to take its place at the next publish.
 * Only a file of the same kind replaces (an image another image); a file
 * already waiting is dropped from storage.
 */
export async function stageReplacement(
  ctx: MutationCtx,
  { mediaId, file }: { mediaId: Id<'media'>; file: ReplacingFile },
): Promise<'staged' | 'mismatch'> {
  const media = await ctx.db.get(mediaId)
  if (
    media === null ||
    media.deletedAt !== undefined ||
    toMediaKindFromMime(media.mime) !== toMediaKindFromMime(file.mime)
  ) {
    await dropStoredFile(ctx, file.objectKey)
    return 'mismatch'
  }
  if (media.replacement?.objectKey === file.objectKey) {
    return 'staged'
  }
  if (media.replacement !== undefined) {
    await dropStoredFile(ctx, media.replacement.objectKey)
  }
  await ctx.db.patch(mediaId, { replacement: file })
  return 'staged'
}

/** At a publish: every waiting file takes its media's place on the site. */
export async function applyMediaReplacements(ctx: MutationCtx) {
  const rows = await ctx.db
    .query('media')
    .withIndex('by_replacement', (query) =>
      query.gt('replacement.objectKey', ''),
    )
    .take(MAX_MEDIA)
  for (const { _id, objectKey, replacement } of rows) {
    if (replacement !== undefined) {
      await ctx.db.patch(_id, { ...replacement, replacement: undefined })
      await dropStoredFile(ctx, objectKey)
    }
  }
}

function dropStoredFile(ctx: MutationCtx, objectKey: string) {
  return ctx.scheduler.runAfter(0, internal.media.deleteStoredFile, {
    objectKey,
  })
}
