import { useQuery } from '@tanstack/react-query'

import { useLocale } from '../../shared/i18n/use-locale'
import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
  siteSettingsQueryOptions,
} from './site-settings-query-options'

/**
 * The published menu, locales and SEO for the page's locale (the root loader
 * fills it). Until it is there, or if it cannot be read, the site is as
 * built: every section and language on, no SEO written.
 */
export function useSiteSettings(): SiteSettings {
  const locale = useLocale()
  const { data } = useQuery(siteSettingsQueryOptions(locale))
  return data ?? DEFAULT_SITE_SETTINGS
}
