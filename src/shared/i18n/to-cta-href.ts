import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'

/**
 * Where a call to action points from a page in `locale` (pure): a site path
 * the owner wrote without a locale (`/lavori`) goes to that page in the
 * reader's locale; any other address (`mailto:`, `https:`) stays as it is.
 */
export function toCtaHref(href: string, locale: Locale): string {
  const isSitePath = href.startsWith('/') && !href.startsWith('//')
  return isSitePath ? toPathnameInLocale(href, locale) : href
}
