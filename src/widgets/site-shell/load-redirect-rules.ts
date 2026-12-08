import type { QueryClient } from '@tanstack/react-query'

import {
  FIXED_REDIRECT_RULES,
  type RedirectRule,
} from '../../entities/redirect/redirect-rule'
import { siteRedirectsQueryOptions } from '../../entities/site-settings/site-settings-query-options'

/**
 * Every redirect the router applies: the fixed v2 move first (ADR 0001),
 * then the owner's published list. Convex serves that list already checked;
 * if it cannot be read, the fixed rules still apply and the page loads.
 */
export async function loadRedirectRules(
  queryClient: QueryClient,
): Promise<readonly RedirectRule[]> {
  const published = await queryClient
    .query(siteRedirectsQueryOptions())
    .catch(() => [])
  return [
    ...FIXED_REDIRECT_RULES,
    ...published.map(({ from, to, status }) => ({
      from,
      to,
      statusCode: status,
    })),
  ]
}
