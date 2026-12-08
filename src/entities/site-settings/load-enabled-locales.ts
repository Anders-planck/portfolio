import type { QueryClient } from '@tanstack/react-query'

import { type Locale, LOCALES } from '../../shared/i18n/locale'
import { enabledLocalesQueryOptions } from './site-settings-query-options'

/**
 * The locales the site serves. If Convex cannot say, every locale is served,
 * so a read that fails never turns readers away.
 */
export async function loadEnabledLocales(
  queryClient: QueryClient,
): Promise<readonly Locale[]> {
  return queryClient.query(enabledLocalesQueryOptions()).catch(() => LOCALES)
}
