import { isNotFound } from '@tanstack/react-router'

import { isCmsPathname } from '../../shared/router/is-cms-pathname'
import type { ShellData } from './read-seo'
import { toAddressHead } from './to-address-head'
import { toNotFoundHead } from './to-not-found-head'

/** The part of a router match the shell head reads. */
interface MatchState {
  status: string
  pathname: string
  error?: unknown
}

/**
 * Whether the router is showing the 404 page: a route (the locale segment,
 * the catch-all `{-$locale}/$`, a missing project) threw not-found. The
 * route that shows it either has status `notFound` or, for the root, keeps
 * `success` with the not-found as its error.
 */
export function hasNotFoundMatch(matches: readonly MatchState[]): boolean {
  return matches.some(
    (match) => match.status === 'notFound' || isNotFound(match.error),
  )
}

/**
 * The root route's `head`: the meta of every page and the address part of
 * the page on screen, or the 404 title. Titles and descriptions come from
 * the page's own route (`toPageHead`). `shell` is what the root loader
 * returned (the address's locale: on a 404 no match may carry it); without
 * it only the shared meta is known.
 */
export function toShellHead({
  matches,
  shell,
}: {
  matches: readonly MatchState[]
  shell: ShellData | undefined
}) {
  const sharedMeta = [
    { charSet: 'utf-8' },
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
  ]
  if (shell === undefined) {
    return { meta: sharedMeta, links: [] }
  }
  const { locale, siteOrigin, settings } = shell
  if (hasNotFoundMatch(matches)) {
    const seo = { entry: settings.seo.notFound, siteOrigin }
    return {
      meta: [...sharedMeta, ...toNotFoundHead(locale, seo).meta],
      links: [],
    }
  }
  // An index route's match ends in a slash (`/lavori/`), its address does not.
  const pathname = matches.at(-1)?.pathname.replace(/(?<=.)\/$/, '') ?? '/'
  // The CMS is no page of the site: no canonical, hreflang or OG of its own.
  if (isCmsPathname(pathname)) {
    return { meta: sharedMeta, links: [] }
  }
  const address = toAddressHead({
    siteOrigin,
    pathname,
    enabledLocales: settings.enabledLocales,
    slugs: settings.slugs,
  })
  return { meta: [...sharedMeta, ...address.meta], links: address.links }
}
