import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { readImageTransformOrigin, readMediaStorageSettings } from '../env'
import { toFilePreview } from '../media/library'
import { MAX_MEDIA } from '../media/tables'
import { mediaUsageValidator, readMediaUsages } from '../media/usage'
import { imageSourcesValidator } from '../media/variants'

/**
 * The replaced files Pubblica lists beside the documents (PubblicaMedia):
 * the file live now and the one waiting, and where the site shows it.
 */

const fileViewValidator = v.object({
  bytes: v.number(),
  widthPx: v.union(v.number(), v.null()),
  heightPx: v.union(v.number(), v.null()),
  preview: v.union(imageSourcesValidator, v.null()),
})

export const pendingMediaValidator = v.object({
  mediaId: v.id('media'),
  /** The name the CMS shows: the waiting file's. */
  fileName: v.string(),
  /** The waiting file, which publish checks (stale guard). */
  objectKey: v.string(),
  from: fileViewValidator,
  to: fileViewValidator,
  /** Where the published site shows it now. */
  usages: v.array(mediaUsageValidator),
})
export type PendingMedia = Infer<typeof pendingMediaValidator>

/** The media outside the Cestino with a file waiting to replace theirs. */
async function readWaitingMedia(ctx: QueryCtx) {
  const waiting = await ctx.db
    .query('media')
    .withIndex('by_replacement', (query) =>
      query.gt('replacement.objectKey', ''),
    )
    .take(MAX_MEDIA)
  return waiting.filter((media) => media.deletedAt === undefined)
}

export async function readPendingMedia(ctx: QueryCtx): Promise<PendingMedia[]> {
  const listed = await readWaitingMedia(ctx)
  if (listed.length === 0) {
    return []
  }
  const origins = {
    publicOrigin: readMediaStorageSettings()?.publicOrigin ?? null,
    transformOrigin: readImageTransformOrigin(),
  }
  const usages = await readMediaUsages(ctx)
  return listed.flatMap((media) => {
    const { replacement } = media
    if (replacement === undefined) {
      return []
    }
    const toView = (file: typeof replacement) => ({
      bytes: file.bytes,
      widthPx: file.widthPx,
      heightPx: file.heightPx,
      preview: toFilePreview(file, origins),
    })
    return [
      {
        mediaId: media._id,
        fileName: replacement.fileName,
        objectKey: replacement.objectKey,
        from: toView(media),
        to: toView(replacement),
        usages: (usages.get(media._id) ?? []).filter(
          ({ state }) => state === 'live',
        ),
      },
    ]
  })
}

/** How many replaced files wait: the menu counts them with the drafts. */
export async function countPendingMedia(ctx: QueryCtx) {
  return (await readWaitingMedia(ctx)).length
}
