import { ConvexHttpClient } from 'convex/browser'

import { api } from '../../../convex/_generated/api'
import { readConvexUrl, readSiteOriginSetting } from '../../shared/config/env'
import { toSiteOrigin } from './site-origin'
import { toRobotsTxt, toSitemapXml } from './to-sitemap-xml'

/** Where this request's absolute URLs point. */
export function readOrigin(request: Request) {
  return toSiteOrigin({
    configuredOrigin: readSiteOriginSetting(),
    requestOrigin: new URL(request.url).origin,
  })
}

/** The response of `/sitemap.xml`: read from Convex on every request, cached briefly. */
export async function serveSitemap(request: Request): Promise<Response> {
  const entries = await new ConvexHttpClient(readConvexUrl()).query(
    api.sitemap.getEntries,
    {},
  )
  return new Response(toSitemapXml(entries, readOrigin(request)), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}

/** The response of `/robots.txt`. */
export function serveRobots(request: Request): Response {
  return new Response(toRobotsTxt(readOrigin(request)), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
