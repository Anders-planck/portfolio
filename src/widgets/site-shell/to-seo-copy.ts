import type { SeoEntry } from '../../entities/site-settings/site-settings-query-options'
import type { SiteOrigin } from './site-origin'

/** The title and description a page shows in its head. */
export interface PageCopy {
  title: string
  description: string
}

/** The published SEO of a page and what is needed to apply it. */
export interface SeoInput {
  entry: SeoEntry
  siteOrigin: SiteOrigin
  /** What `{title}` becomes in a template page: the project's or note's title. */
  subject?: string
  /** The page has its own SEO text, which the owner's template never replaces. */
  hasOwn?: { title?: boolean; description?: boolean }
}

/**
 * The page's built-in copy, with the owner's published SEO text laid over it:
 * a written title or description replaces the built-in one, `{title}` in a
 * template becomes the page's own title, and text the page itself carries
 * (a project's own SEO) stays.
 */
export function toSeoCopy(
  builtIn: PageCopy,
  seo: SeoInput | undefined,
): PageCopy {
  if (seo === undefined) {
    return builtIn
  }
  const { entry, subject = '', hasOwn } = seo
  const title =
    hasOwn?.title === true || entry.title === ''
      ? builtIn.title
      : entry.title.replaceAll('{title}', () => subject)
  const description =
    hasOwn?.description === true || entry.description === ''
      ? builtIn.description
      : entry.description
  return { title, description }
}

/**
 * The absolute address of the Open Graph image: an `http(s)` address as it
 * is, a path on the media host after the site's origin. Anything else
 * (another scheme, a protocol-relative address) is not linked.
 */
export function toOgImageUrl(
  url: string,
  siteOrigin: SiteOrigin,
): string | undefined {
  if (url.startsWith('https://') || url.startsWith('http://')) {
    return url
  }
  if (url.startsWith('/') && !url.startsWith('//')) {
    return `${siteOrigin.canonicalOrigin}${url}`
  }
  return undefined
}

/** The `og:image` meta of a page's SEO, with the alt of its locale; none without an image. */
export function toOgImageMeta(seo: SeoInput | undefined) {
  const image = seo?.entry.ogImage
  if (seo === undefined || image === null || image === undefined) {
    return []
  }
  const url = toOgImageUrl(image.url, seo.siteOrigin)
  if (url === undefined) {
    return []
  }
  return [
    { property: 'og:image', content: url },
    ...(image.alt === ''
      ? []
      : [{ property: 'og:image:alt', content: image.alt }]),
    { name: 'twitter:card', content: 'summary_large_image' },
  ]
}
