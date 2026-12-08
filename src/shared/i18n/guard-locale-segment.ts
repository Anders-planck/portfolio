import { notFound } from '@tanstack/react-router'

import { isPrefixedLocale, type Locale } from './locale'

/**
 * For the `{-$locale}` route's `beforeLoad`: no segment, or a prefix of a
 * locale the site serves (`en`, `fr`, `de` when the owner has them on), pass;
 * any other first segment is a page that does not exist.
 */
export function guardLocaleSegment(
  segment: string | undefined,
  enabledLocales: readonly Locale[],
): void {
  if (segment === undefined) {
    return
  }
  if (isPrefixedLocale(segment) && enabledLocales.includes(segment)) {
    return
  }
  notFound({ throw: true })
}
