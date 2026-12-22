import { NOTE_FEED_PATH } from '../../entities/note/note-feed-path'
import {
  type LocalizedSlugs,
  toPathnameOfPageInLocale,
} from '../../entities/site-settings/localized-address'
import {
  DEFAULT_LOCALE,
  type Locale,
  LOCALES,
  toLocaleFromPathname,
  toPathnameInLocale,
  toUnprefixedPathname,
} from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import type { SiteOrigin } from './site-origin'

export type AddressMeta =
  { name: string; content: string } | { property: string; content: string }

export interface AddressLink {
  rel: 'canonical' | 'alternate'
  href: string
  hrefLang?: string
  type?: 'application/rss+xml'
  title?: string
}

/** The Note list and the notes under it. */
const NOTE_PATH_PATTERN = /^\/note(\/|$)/

/** The Note pages announce the feed of their language. */
function toFeedLinks(pathname: string, origin: string): AddressLink[] {
  if (!NOTE_PATH_PATTERN.test(toUnprefixedPathname(pathname))) {
    return []
  }
  const locale = toLocaleFromPathname(pathname)
  const { notes, site } = toMessagesFromLocale(locale)
  return [
    {
      rel: 'alternate',
      type: 'application/rss+xml',
      title: `${notes.title} · ${site.name}`,
      href: `${origin}${toPathnameInLocale(NOTE_FEED_PATH, locale)}`,
    },
  ]
}

/** Open Graph wants language and territory. */
const OPEN_GRAPH_LOCALES: Record<Locale, string> = {
  it: 'it_IT',
  en: 'en_GB',
  fr: 'fr_FR',
  de: 'de_DE',
}

/**
 * The part of a page's head that depends on its address: canonical, one
 * hreflang link per locale plus `x-default` (the IT page), `og:url` and
 * `og:locale`, and `noindex` off the production host. Every locale the owner
 * keeps on serves every page (a missing translation falls back with a
 * notice), so each page links them all. The router does not merge links, so only the root route
 * returns this.
 */
export function toAddressHead({
  siteOrigin,
  pathname,
  enabledLocales = LOCALES,
  slugs = [],
}: {
  siteOrigin: SiteOrigin
  pathname: string
  /** The locales the site serves; the others are not linked. */
  enabledLocales?: readonly Locale[]
  /** Where a project or note has another address in a language. */
  slugs?: LocalizedSlugs
}): { meta: AddressMeta[]; links: AddressLink[] } {
  const locale = toLocaleFromPathname(pathname)
  const toUrlInLocale = (target: Locale) =>
    `${siteOrigin.canonicalOrigin}${toPathnameOfPageInLocale(slugs, pathname, target)}`
  const canonicalUrl = toUrlInLocale(locale)
  return {
    meta: [
      { property: 'og:url', content: canonicalUrl },
      // No og:locale:alternate: the router keeps one meta per property.
      { property: 'og:locale', content: OPEN_GRAPH_LOCALES[locale] },
      ...(siteOrigin.isIndexable
        ? []
        : [{ name: 'robots', content: 'noindex' }]),
    ],
    links: [
      { rel: 'canonical', href: canonicalUrl },
      ...enabledLocales.map((other) => ({
        rel: 'alternate' as const,
        hrefLang: other,
        href: toUrlInLocale(other),
      })),
      {
        rel: 'alternate',
        hrefLang: 'x-default',
        href: toUrlInLocale(DEFAULT_LOCALE),
      },
      ...toFeedLinks(pathname, siteOrigin.canonicalOrigin),
    ],
  }
}
