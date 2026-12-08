import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import type { Locale } from '../content/locales'
import { readFigureMedia } from '../media/figures'
import type { ImageSources } from '../media/variants'
import { SOURCE_LOCALE } from '../translations/fields'
import type { ServedSeoEntry, ServedSiteSettings } from './serve'

/**
 * The Open Graph image of a page as a crawler fetches it: an absolute-path
 * address on the media host and the alt text of the page's locale. Pure
 * rules here; the one read is `readOgImages`.
 */

export const ogImageValidator = v.object({
  url: v.string(),
  alt: v.string(),
})
export type OgImage = Infer<typeof ogImageValidator>

/** A page's SEO as the site shows it: texts and the image ready to link. */
export const publicSeoEntryValidator = v.object({
  title: v.string(),
  description: v.string(),
  ogImage: v.union(ogImageValidator, v.null()),
})
export type PublicSeoEntry = Infer<typeof publicSeoEntryValidator>

export const publicSeoValidator = v.object({
  home: publicSeoEntryValidator,
  projects: publicSeoEntryValidator,
  careerPath: publicSeoEntryValidator,
  notes: publicSeoEntryValidator,
  project: publicSeoEntryValidator,
  note: publicSeoEntryValidator,
  notFound: publicSeoEntryValidator,
})
export type PublicSeo = Infer<typeof publicSeoValidator>

/** The largest variant in `srcset` (a crawler wants the big one), else `src`. */
export function toLargestSource({ src, srcSet }: ImageSources): string {
  const entries = (srcSet ?? '').split(',').map((entry) => entry.trim())
  const [largest = ''] = entries.slice(-1)
  const [url = ''] = largest.split(' ')
  return url === '' ? src : url
}

/**
 * The OG images of the served SEO entries by media id: the image if it is
 * one the site shows, with the alt of `locale` (the Italian one when that
 * locale has none). An image storage cannot serve is left out.
 */
export async function readOgImages(
  ctx: QueryCtx,
  seo: ServedSiteSettings['seo'],
  locale: Locale,
): Promise<ReadonlyMap<string, OgImage>> {
  const mediaIds = [
    ...new Set(
      Object.values(seo).flatMap(({ ogMediaId }) =>
        ogMediaId === null ? [] : [ogMediaId],
      ),
    ),
  ]
  const media = await readFigureMedia(ctx, mediaIds)
  return new Map(
    [...media].map(([mediaId, image]) => [
      mediaId,
      {
        url: toLargestSource(image.sources),
        alt: image.alts.get(locale) ?? image.alts.get(SOURCE_LOCALE) ?? '',
      },
    ]),
  )
}

/** The served SEO with each image id replaced by the image (or null). */
export function toPublicSeo(
  seo: ServedSiteSettings['seo'],
  images: ReadonlyMap<string, OgImage>,
): PublicSeo {
  const toEntry = ({
    title,
    description,
    ogMediaId,
  }: ServedSeoEntry): PublicSeoEntry => ({
    title,
    description,
    ogImage: ogMediaId === null ? null : (images.get(ogMediaId) ?? null),
  })
  return {
    home: toEntry(seo.home),
    projects: toEntry(seo.projects),
    careerPath: toEntry(seo.careerPath),
    notes: toEntry(seo.notes),
    project: toEntry(seo.project),
    note: toEntry(seo.note),
    notFound: toEntry(seo.notFound),
  }
}
