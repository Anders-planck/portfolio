import { ConvexHttpClient } from 'convex/browser'

import { api } from '../../../convex/_generated/api'
import { readConvexUrl } from '../../shared/config/env'
import {
  DEFAULT_LOCALE,
  isPrefixedLocale,
  type Locale,
} from '../../shared/i18n/locale'
import { toFallbackLocales } from '../../shared/i18n/pick-translation'
import { readOrigin } from './serve-sitemap'
import { toRssXml } from './to-rss-xml'

/**
 * The response of `/note/rss.xml` and its prefixed copies. A server handler
 * skips the locale route's guard, so an unknown or switched-off language is
 * refused here.
 */
export async function serveFeed(
  request: Request,
  segment: string | undefined,
): Promise<Response> {
  const notFound = new Response('Not found', { status: 404 })
  if (segment !== undefined && !isPrefixedLocale(segment)) {
    return notFound
  }
  const locale: Locale = segment ?? DEFAULT_LOCALE
  const convex = new ConvexHttpClient(readConvexUrl())
  const [settings, cards] = await Promise.all([
    convex.query(api.siteSettings.getPublished, {
      locales: [locale, ...toFallbackLocales(locale)],
    }),
    convex.query(api.notes.listPublished, {}),
  ])
  if (!settings.enabledLocales.includes(locale)) {
    return notFound
  }
  const xml = toRssXml({
    cards,
    settings,
    siteOrigin: readOrigin(request),
    locale,
  })
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
