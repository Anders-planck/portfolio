import { DEFAULT_LOCALE, type Locale } from './locale'

/**
 * Where a page goes when its locale has no translation: English, then the
 * Italian source (user story 19), so a reader never hits a dead end.
 */
const FALLBACK_LOCALES: readonly Locale[] = ['en', DEFAULT_LOCALE]

/**
 * The locales a page may fall back to from `requestedLocale`, in order: what
 * a loader fetches when the requested translation is missing.
 */
export function toFallbackLocales(requestedLocale: Locale): Locale[] {
  return FALLBACK_LOCALES.filter((locale) => locale !== requestedLocale)
}
