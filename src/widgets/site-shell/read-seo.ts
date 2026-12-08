import type {
  SeoEntry,
  SiteSettings,
} from '../../entities/site-settings/site-settings-query-options'
import type { Locale } from '../../shared/i18n/locale'
import type { SiteOrigin } from './site-origin'
import type { SeoInput } from './to-seo-copy'

/** What the root loader returns, which every page head may read. */
export interface ShellData {
  locale: Locale
  siteOrigin: SiteOrigin
  settings: SiteSettings
}

/** The part of a router match this reads. */
interface MatchData {
  routeId: string
  loaderData?: unknown
}

const ROOT_ROUTE_ID = '__root__'

function isShellData(value: unknown): value is ShellData {
  return (
    typeof value === 'object' &&
    value !== null &&
    'settings' in value &&
    'siteOrigin' in value &&
    'locale' in value
  )
}

/** The root loader's data among the matches of a page, if it has loaded. */
export function readShellData(
  matches: readonly MatchData[],
): ShellData | undefined {
  const data = matches.find(
    ({ routeId }) => routeId === ROOT_ROUTE_ID,
  )?.loaderData
  return isShellData(data) ? data : undefined
}

/** The pages whose SEO row the owner edits. */
export type SeoPage = keyof SiteSettings['seo']

/**
 * The published SEO of a page for its route's `head`, to hand to
 * `toPageHead`. Undefined while the shell has not loaded: the page then keeps
 * its built-in copy.
 */
export function readSeo(
  matches: readonly MatchData[],
  page: SeoPage,
  extra: Pick<SeoInput, 'subject' | 'hasOwn'> = {},
): SeoInput | undefined {
  const shell = readShellData(matches)
  if (shell === undefined) {
    return undefined
  }
  const entry: SeoEntry = shell.settings.seo[page]
  return { entry, siteOrigin: shell.siteOrigin, ...extra }
}
