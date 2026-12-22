import { queryOptions, skipToken } from '@tanstack/react-query'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { getAppearanceCss, getPreviewAppearanceCss } from './get-appearance-css'

/** The published params, live: a publish reaches open pages at once. */
export function appearanceQueryOptions() {
  return convexQueryOptions(api.appearance.getPublished, {})
}

/**
 * The CSS of the published params, with the params the server made it from.
 * One key, so a refetch that fails keeps the last good CSS. `useAppearance`
 * refetches when the live params move past it.
 */
export function appearanceCssQueryOptions() {
  return queryOptions({
    queryKey: ['appearance-css'],
    queryFn: () => getAppearanceCss(),
    staleTime: 'static',
  })
}

/**
 * The draft appearance a preview token opens, apart from the published
 * queries so it never reaches a page without the token. Off without one.
 */
export function appearancePreviewQueryOptions(token: string | undefined) {
  return queryOptions({
    queryKey: ['appearance-preview', token],
    queryFn:
      token === undefined
        ? skipToken
        : () => getPreviewAppearanceCss({ data: { token } }),
    retry: false,
  })
}
