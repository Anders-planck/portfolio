import { type Infer, v } from 'convex/values'

import type { Doc } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'
import { LOCALES, localeValidator } from '../content/locales'
import { readImageTransformOrigin, readMediaStorageSettings } from '../env'
import { MAX_ALT_LENGTH, readAltRecords, toAltByLocale } from './alts'
import {
  MAX_MEDIA_BYTES,
  MEDIA_MIMES,
  mediaKindValidator,
  mediaMimeValidator,
  toMediaKindFromMime,
} from './files'
import { toShownFile } from './remove'
import { toPublicObjectUrl } from './storage'
import { altReviewStateValidator, MAX_MEDIA } from './tables'
import { type MediaUsage, mediaUsageValidator, readMediaUsages } from './usage'
import { imageSourcesValidator, toImageSources } from './variants'

/** CMS Media: every upload with its alt per locale and where it is used. */

const mediaEntryValidator = v.object({
  mediaId: v.id('media'),
  fileName: v.string(),
  mime: mediaMimeValidator,
  kind: mediaKindValidator,
  bytes: v.number(),
  widthPx: v.union(v.number(), v.null()),
  heightPx: v.union(v.number(), v.null()),
  uploadedAt: v.number(),
  /** The original on the public origin; null while storage is not configured. */
  url: v.union(v.string(), v.null()),
  /** Image sources for a preview (variants when transformations are on). */
  preview: v.union(imageSourcesValidator, v.null()),
  alts: v.array(
    v.object({
      locale: localeValidator,
      alt: v.string(),
      reviewState: altReviewStateValidator,
    }),
  ),
  /** Site locales without alt text; empty for a file, which needs none. */
  missingAltLocales: v.array(localeValidator),
  usages: v.array(mediaUsageValidator),
})
export type MediaEntry = Infer<typeof mediaEntryValidator>

export const mediaLibraryValidator = v.object({
  isStorageConfigured: v.boolean(),
  /** Whether images are served as AVIF/WebP variants or as uploaded. */
  hasImageVariants: v.boolean(),
  /** The server's limits, so the CMS picker and fields never copy them. */
  limits: v.object({
    acceptedMimes: v.array(mediaMimeValidator),
    maxBytes: v.number(),
    maxAltLength: v.number(),
  }),
  media: v.array(mediaEntryValidator),
})

export async function readMediaLibrary(ctx: QueryCtx) {
  const settings = readMediaStorageSettings()
  const transformOrigin = readImageTransformOrigin()
  const [rows, usages] = await Promise.all([
    // A media in the Cestino is listed there, not here.
    ctx.db
      .query('media')
      .withIndex('by_deleted_at', (query) => query.eq('deletedAt', undefined))
      .order('desc')
      .take(MAX_MEDIA),
    readMediaUsages(ctx),
  ])
  const media = await Promise.all(
    rows.map(async (row) =>
      toMediaEntryFromRow(row, {
        publicOrigin: settings?.publicOrigin ?? null,
        transformOrigin,
        alts: await readAltRecords(ctx, row._id),
        usages: usages.get(row._id) ?? [],
      }),
    ),
  )
  return {
    isStorageConfigured: settings !== null,
    hasImageVariants: transformOrigin !== null,
    limits: {
      acceptedMimes: [...MEDIA_MIMES],
      maxBytes: MAX_MEDIA_BYTES,
      maxAltLength: MAX_ALT_LENGTH,
    },
    media,
  }
}

function toMediaEntryFromRow(
  row: Doc<'media'>,
  related: {
    publicOrigin: string | null
    transformOrigin: string | null
    alts: Doc<'mediaAlt'>[]
    usages: MediaUsage[]
  },
): MediaEntry {
  // The CMS shows a replacing file at once; the site, after the publish.
  const file = toShownFile(row)
  const kind = toMediaKindFromMime(file.mime)
  const url =
    related.publicOrigin === null
      ? null
      : toPublicObjectUrl(related.publicOrigin, file.objectKey)
  const preview = toPreview(url, file.widthPx, related.transformOrigin)
  return {
    mediaId: row._id,
    fileName: file.fileName,
    mime: file.mime,
    kind,
    bytes: file.bytes,
    widthPx: file.widthPx,
    heightPx: file.heightPx,
    uploadedAt: row.uploadedAt,
    url,
    preview,
    alts: related.alts.map(({ locale, alt, reviewState }) => ({
      locale,
      alt,
      reviewState,
    })),
    missingAltLocales: toMissingAltLocales(kind, related.alts),
    usages: related.usages,
  }
}

function toMissingAltLocales(
  kind: MediaEntry['kind'],
  alts: Doc<'mediaAlt'>[],
): MediaEntry['missingAltLocales'] {
  if (kind === 'file') {
    return []
  }
  const altByLocale = toAltByLocale(alts)
  return LOCALES.filter((locale) => !altByLocale.has(locale))
}

/** A stored file's preview for the CMS (Media, Pubblica). */
export function toFilePreview(
  file: { objectKey: string; widthPx: number | null },
  origins: { publicOrigin: string | null; transformOrigin: string | null },
) {
  const url =
    origins.publicOrigin === null
      ? null
      : toPublicObjectUrl(origins.publicOrigin, file.objectKey)
  return toPreview(url, file.widthPx, origins.transformOrigin)
}

/** Image sources for a preview; none for a file or while storage is off. */
function toPreview(
  url: string | null,
  widthPx: number | null,
  transformOrigin: string | null,
) {
  // Only images have a pixel width (`files.ts` checks it on upload).
  if (url === null || widthPx === null) {
    return null
  }
  return toImageSources({ originalUrl: url, widthPx }, transformOrigin)
}
