import type { QueryClient } from '@tanstack/react-query'

import { loadAppearance } from '../../entities/appearance/load-appearance'
import { publishedCvQueryOptions } from '../../entities/media/published-cv-query-options'
import { profileQueryOptions } from '../../entities/profile/profile-query-options'
import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
  siteSettingsQueryOptions,
} from '../../entities/site-settings/site-settings-query-options'
import { astryxCatalogQueryOptions } from '../../shared/i18n/astryx-catalog-query-options'
import { type Locale, toLocaleFromPathname } from '../../shared/i18n/locale'
import type { SiteOrigin } from './site-origin'
import { siteOriginQueryOptions } from './site-origin-query-options'

/**
 * Fills what the shell renders with, for the root loader: the published
 * appearance, the Astryx words of the page's locale, the site origin, the
 * published Profile (the footer's contacts), CV (header, footer) and site
 * settings (menu, languages, SEO). On the server, so the first paint has
 * them; on a client navigation the next locale's words load before the page
 * changes. Returns what the root head needs.
 */
export async function loadSiteShell(
  queryClient: QueryClient,
  pathname: string,
): Promise<{
  locale: Locale
  siteOrigin: SiteOrigin
  settings: SiteSettings
}> {
  const locale = toLocaleFromPathname(pathname)
  const [siteOrigin, settings] = await Promise.all([
    queryClient.query(siteOriginQueryOptions()),
    // Menu, languages and SEO are extra: without them the site is as built.
    queryClient
      .query(siteSettingsQueryOptions(locale))
      .catch(() => DEFAULT_SITE_SETTINGS),
    loadAppearance(queryClient),
    queryClient.query(astryxCatalogQueryOptions(locale)),
    // The footer's contacts are extra: a failure leaves them out, not the page.
    queryClient.query(profileQueryOptions(locale)).catch(() => null),
    queryClient.query(publishedCvQueryOptions()).catch(() => null),
  ])
  return { locale, siteOrigin, settings }
}
