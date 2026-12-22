import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toFallbackLocales } from '../../shared/i18n/pick-translation'

/** The published menu, locales and SEO of the site, as Convex serves them. */
export type SiteSettings = FunctionReturnType<
  typeof api.siteSettings.getPublished
>

/** The SEO of one page: texts and the Open Graph image, each maybe empty. */
export type SeoEntry = SiteSettings['seo']['home']

const EMPTY_SEO_ENTRY: SeoEntry = { title: '', description: '', ogImage: null }

/** What the site is before anything is published (the same as Convex's). */
export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  menu: ['projects', 'notes', 'careerPath'],
  isCvButtonVisible: true,
  keepsPageOnLanguageSwitch: true,
  isSitemapEnabled: true,
  isPersonDataEnabled: true,
  labels: { projects: '', notes: '', careerPath: '', cv: '' },
  enabledLocales: ['it', 'en', 'fr', 'de'],
  seo: {
    home: EMPTY_SEO_ENTRY,
    projects: EMPTY_SEO_ENTRY,
    careerPath: EMPTY_SEO_ENTRY,
    notes: EMPTY_SEO_ENTRY,
    project: EMPTY_SEO_ENTRY,
    note: EMPTY_SEO_ENTRY,
    notFound: EMPTY_SEO_ENTRY,
  },
  slugs: [],
  retiredSlugs: [],
}

/**
 * The published settings for a page in `locale`, live: a publish reaches open
 * pages. The page's locale comes first, then the fallbacks, so each SEO text
 * falls back on its own.
 */
export function siteSettingsQueryOptions(locale: Locale) {
  return convexQueryOptions(api.siteSettings.getPublished, {
    locales: [locale, ...toFallbackLocales(locale)],
  })
}

/** The redirects the owner published, as the router applies them. */
export function siteRedirectsQueryOptions() {
  return convexQueryOptions(api.siteSettings.getRedirects, {})
}

/** The locales the site serves. */
export function enabledLocalesQueryOptions() {
  return convexQueryOptions(api.siteSettings.getEnabledLocales, {})
}
