import { defineTable } from 'convex/server'
import { type Infer, v } from 'convex/values'

import { localeValidator } from '../content/locales'
import { mediaMimeValidator } from './files'

/**
 * The media tables (README), spread into `convex/schema.ts`. Media and alt
 * text are live data like metrics: a new upload or alt shows at once
 * wherever a published document already points at the media.
 */

/** The most media one read lists; a portfolio has tens. */
export const MAX_MEDIA = 500

/** Who wrote an alt: the owner (reviewed) or the AI assistant (ticket 14). */
export const altReviewStateValidator = v.union(
  v.literal('reviewed'),
  v.literal('to-review'),
)
export type AltReviewState = Infer<typeof altReviewStateValidator>

/** A file uploaded by «Sostituisci il file», waiting for the publish. */
export const replacingFileValidator = v.object({
  objectKey: v.string(),
  fileName: v.string(),
  mime: mediaMimeValidator,
  bytes: v.number(),
  widthPx: v.union(v.number(), v.null()),
  heightPx: v.union(v.number(), v.null()),
})

export const MEDIA_TABLES = {
  media: defineTable({
    /** The object in the R2 bucket; also the path under the public origin. */
    objectKey: v.string(),
    /** The name the owner uploaded, shown in the CMS. */
    fileName: v.string(),
    mime: mediaMimeValidator,
    bytes: v.number(),
    widthPx: v.union(v.number(), v.null()),
    heightPx: v.union(v.number(), v.null()),
    /** The upload that created it: a repeated completion finds it here. */
    uploadRequestId: v.string(),
    uploadedAt: v.number(),
    /** Set while it is in the Cestino («Elimina», `remove.ts`). */
    deletedAt: v.optional(v.number()),
    /** A file that takes this one's place at the next publish. */
    replacement: v.optional(replacingFileValidator),
  })
    .index('by_upload_request_id', ['uploadRequestId'])
    .index('by_deleted_at', ['deletedAt'])
    .index('by_replacement', ['replacement.objectKey']),

  /** Alt text of an image, one record per locale. */
  mediaAlt: defineTable({
    mediaId: v.id('media'),
    locale: localeValidator,
    alt: v.string(),
    reviewState: altReviewStateValidator,
    updatedAt: v.number(),
  }).index('by_media_and_locale', ['mediaId', 'locale']),
}
