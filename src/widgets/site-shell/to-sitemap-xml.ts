import {
  type LocalizedSlugs,
  toPathOfDocument,
} from '../../entities/site-settings/localized-address'
import {
  DEFAULT_LOCALE,
  type Locale,
  toPathnameInLocale,
} from '../../shared/i18n/locale'
import type { SiteOrigin } from './site-origin'
import { type SiteSectionKey, toVisibleSections } from './site-sections'

/** What the sitemap lists: only published, shown pages (Convex `sitemap.getEntries`). */
export interface SitemapEntries {
  locales: readonly Locale[]
  sections: readonly SiteSectionKey[]
  projects: readonly string[]
  notes: readonly string[]
  /** Where a project or note has another address in a language. */
  slugs: LocalizedSlugs
}

const XML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

export function escapeXml(text: string): string {
  return text.replaceAll(
    /[&<>"']/g,
    (character) => XML_ESCAPES[character] ?? '',
  )
}

/** The unprefixed path of a listed page in a locale. */
type PathIn = (locale: Locale) => string

/** Every listed page, home first, as its path in each language. */
function toPaths({
  sections,
  projects,
  notes,
  slugs,
}: SitemapEntries): PathIn[] {
  const fixed =
    (path: string): PathIn =>
    () =>
      path
  return [
    fixed('/'),
    ...toVisibleSections(sections).map(({ path }) => fixed(path)),
    ...projects.map(
      (key): PathIn =>
        (locale) =>
          toPathOfDocument(slugs, { kind: 'project', key }, locale),
    ),
    ...notes.map(
      (key): PathIn =>
        (locale) =>
          toPathOfDocument(slugs, { kind: 'note', key }, locale),
    ),
  ]
}

function toUrlElement(
  pathIn: PathIn,
  { canonicalOrigin }: SiteOrigin,
  locales: readonly Locale[],
): string {
  const toUrl = (locale: Locale) =>
    escapeXml(`${canonicalOrigin}${toPathnameInLocale(pathIn(locale), locale)}`)
  const alternates = [
    ...locales.map(
      (locale) =>
        `    <xhtml:link rel="alternate" hreflang="${locale}" href="${toUrl(locale)}"/>`,
    ),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${toUrl(DEFAULT_LOCALE)}"/>`,
  ].join('\n')
  return locales
    .map(
      (locale) =>
        `  <url>\n    <loc>${toUrl(locale)}</loc>\n${alternates}\n  </url>`,
    )
    .join('\n')
}

/**
 * The sitemap of the published site: every page in every language the
 * owner keeps on, each with its hreflang alternates. Off the production host
 * (or without `SITE_ORIGIN`) the site is not indexable, so the list is empty.
 */
export function toSitemapXml(
  entries: SitemapEntries,
  siteOrigin: SiteOrigin,
): string {
  const urls = siteOrigin.isIndexable
    ? toPaths(entries)
        .map((pathIn) => toUrlElement(pathIn, siteOrigin, entries.locales))
        .join('\n')
    : ''
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls === '' ? '' : `\n${urls}`}\n</urlset>\n`
}

/**
 * The robots file: crawlers may read the site on the production host and
 * are kept out of the CMS; anywhere else nothing is indexed.
 */
export function toRobotsTxt(
  siteOrigin: SiteOrigin,
  { hasSitemap }: { hasSitemap: boolean },
): string {
  if (!siteOrigin.isIndexable) {
    return 'User-agent: *\nDisallow: /\n'
  }
  const sitemap = hasSitemap
    ? `\nSitemap: ${siteOrigin.canonicalOrigin}/sitemap.xml\n`
    : ''
  return `User-agent: *\nDisallow: /cms\nAllow: /\n${sitemap}`
}
