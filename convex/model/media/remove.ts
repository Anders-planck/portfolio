import { type Infer, v } from 'convex/values'

import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { recordActivity } from '../activity/log'
import { readAltRecords } from './alts'
import { dropStoredFile, isMediaInHistory } from './filechanges'
import { toMediaKindFromMime } from './files'
import { MAX_MEDIA, type replacingFileValidator } from './tables'
import { readMediaUsages } from './usage'

/**
 * «Elimina» and «Sostituisci il file» of a media (README "Delete and
 * replace"). A deleted media stays in its row, marked, with its alts: the
 * Cestino lists it and a restore clears the mark. A replacing file waits on
 * the row until a publish chooses it (`filechanges.ts`), so the site keeps
 * the old one till then.
 */

export const mediaDeleteOutcomeValidator = v.union(
  v.object({ kind: v.literal('deleted') }),
  /** Something uses it, in so many places: the owner removes it there first. */
  v.object({ kind: v.literal('in-use'), places: v.number() }),
  /** A release in Cronologia shows it: «Torna qui» would want it back. */
  v.object({ kind: v.literal('in-history') }),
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
  const places = await countPlaces(ctx, mediaId)
  if (places > 0) {
    return { kind: 'in-use', places }
  }
  await ctx.db.patch(mediaId, { deletedAt: now })
  await recordActivity(
    ctx,
    { kind: 'media-moved-to-trash', fileName: media.fileName },
    now,
  )
  return { kind: 'deleted' }
}

/** The places that use a media: a field of a document, in any language or version. */
async function countPlaces(ctx: QueryCtx, mediaId: Id<'media'>) {
  const usages = (await readMediaUsages(ctx)).get(mediaId) ?? []
  return new Set(
    usages.map(({ collection, key, field }) => `${collection} ${key} ${field}`),
  ).size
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
 * uses it: a note restored from the Cestino can name it again, and a release
 * in Cronologia keeps it for «Torna qui».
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
  const places = await countPlaces(ctx, mediaId)
  if (places > 0) {
    return { kind: 'in-use', places }
  }
  if (await isMediaInHistory(ctx, mediaId)) {
    return { kind: 'in-history' }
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
 * Puts an uploaded file on the media, to take its place when a publish
 * chooses it. Only a file of the same kind replaces (an image another
 * image); a file already waiting leaves storage unless a release names it.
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
  await ctx.db.patch(mediaId, { replacement: file })
  if (media.replacement !== undefined) {
    await dropStoredFile(ctx, media.replacement.objectKey)
  }
  return 'staged'
}
