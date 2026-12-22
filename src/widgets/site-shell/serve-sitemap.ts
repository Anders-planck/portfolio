import { ConvexHttpClient } from 'convex/browser'

import { api } from '../../../convex/_generated/api'
import { readConvexUrl, readSiteOriginSetting } from '../../shared/config/env'
import { DEFAULT_LOCALE } from '../../shared/i18n/locale'
import { toSiteOrigin } from './site-origin'
import { toRobotsTxt, toSitemapXml } from './to-sitemap-xml'

/** Where this request's absolute URLs point. */
export function readOrigin(request: Request) {
  return toSiteOrigin({
    configuredOrigin: readSiteOriginSetting(),
    requestOrigin: new URL(request.url).origin,
  })
}

/** Whether the owner keeps the sitemap on (Navigazione e SEO, published). */
async function readHasSitemap(client: ConvexHttpClient): Promise<boolean> {
  const settings = await client.query(api.siteSettings.getPublished, {
    locales: [DEFAULT_LOCALE],
  })
  return settings.isSitemapEnabled
}

/** The response of `/sitemap.xml`: read from Convex on every request, cached briefly. */
export async function serveSitemap(request: Request): Promise<Response> {
  const client = new ConvexHttpClient(readConvexUrl())
  if (!(await readHasSitemap(client))) {
    return new Response('Not found', { status: 404 })
  }
  const entries = await client.query(api.sitemap.getEntries, {})
  return new Response(toSitemapXml(entries, readOrigin(request)), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}

/** The response of `/robots.txt`. */
export async function serveRobots(request: Request): Promise<Response> {
  const origin = readOrigin(request)
  // A host that is not indexed closes everything: no need to ask Convex.
  const hasSitemap =
    origin.isIndexable &&
    (await readHasSitemap(new ConvexHttpClient(readConvexUrl())))
  return new Response(toRobotsTxt(origin, { hasSitemap }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
