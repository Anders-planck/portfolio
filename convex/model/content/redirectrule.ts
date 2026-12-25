import type { RuleName } from '../rules/names'
import { LOCALES } from './locales'
import type { RuleContext } from './rulecontext'
import { SITE_SETTINGS_LIMITS, type SiteRedirect } from './sitesettings'
import type { Snapshot } from './snapshot'

/**
 * The redirects the owner writes (pure): each address is a site path
 * (`/projects/:slug`), a `:name` segment matches any one segment and fills
 * the same `:name` in the target. They must not point off the site (a
 * redirect to a written address would be an open redirect), take over the
 * CMS or a locale prefix, repeat an address (the site's own moves too),
 * cover a page the site answers at, or chain into one another.
 * Same finding shape as `rules.ts`, without importing it (see `numeralrule.ts`).
 */

const SEGMENT = /^(?:[A-Za-z0-9._~-]+|:[A-Za-z][A-Za-z0-9]*)$/
/** The first segments the site owns: the CMS and the locale prefixes. */
const RESERVED_FIRST_SEGMENTS: readonly string[] = ['cms', 'api', ...LOCALES]

/**
 * The old addresses the site always redirects (ADR 0001): the `from` side of
 * `FIXED_REDIRECT_RULES` in `src/entities/redirect`, which convex/ cannot import.
 */
const BUILT_IN_REDIRECTS = [{ from: '/projects/:slug' }]

/** The pages of the site in Italian (`/` is refused on its own). */
const SITE_PAGES = ['/lavori', '/note', '/percorso']

/** What the site answers at: projects and notes, from the publish's context. */
export type LivePages = Pick<
  RuleContext,
  'shownProjectKeys' | 'slugClaims' | 'noteSlugClaims'
>

/** The Italian addresses of the pages; the other languages are reserved. */
function toLiveAddresses(pages: LivePages): string[] {
  return [
    ...SITE_PAGES,
    ...[...pages.shownProjectKeys].map((key) => `/lavori/${key}`),
    ...pages.noteSlugClaims.map(({ slug }) => `/note/${slug}`),
    ...pages.slugClaims
      .filter(({ locale }) => locale === 'it')
      .map(
        ({ kind, slug }) =>
          `/${kind === 'project' ? 'lavori' : 'note'}/${slug}`,
      ),
  ]
}

function toSegments(address: string): string[] {
  return address.split('/').slice(1)
}

/** A path made of plain segments or `:name` segments, not `/` itself. */
function isRedirectPath(address: string): boolean {
  if (
    !address.startsWith('/') ||
    address.length > SITE_SETTINGS_LIMITS.redirectAddress
  ) {
    return false
  }
  const segments = toSegments(address)
  return segments.every((segment) => SEGMENT.test(segment))
}

function readParams(address: string): string[] {
  return toSegments(address).filter((segment) => segment.startsWith(':'))
}

/** Whether some address could match both patterns (a `:name` matches any). */
function doPatternsOverlap(left: string, right: string): boolean {
  const leftSegments = toSegments(left)
  const rightSegments = toSegments(right)
  return (
    leftSegments.length === rightSegments.length &&
    leftSegments.every(
      (segment, index) =>
        segment.startsWith(':') ||
        rightSegments[index]?.startsWith(':') === true ||
        segment === rightSegments[index],
    )
  )
}

interface RedirectFinding {
  rule: RuleName
  address?: string
  severity: 'block'
  field: string
  locale: null
  message: string
}

function toBlock(
  rule: RuleName,
  position: number,
  part: 'from' | 'to',
  message: string,
): RedirectFinding {
  return {
    rule,
    severity: 'block',
    field: `redirects.${String(position)}.${part}`,
    locale: null,
    message,
  }
}

/** Whether an earlier redirect, or one the site always makes, takes `from`. */
function isAddressTaken(
  from: string,
  position: number,
  redirects: readonly SiteRedirect[],
): boolean {
  return [...redirects.slice(0, position), ...BUILT_IN_REDIRECTS].some(
    (other) => doPatternsOverlap(other.from, from),
  )
}

function findFromFindings(
  { from }: SiteRedirect,
  position: number,
  redirects: readonly SiteRedirect[],
  liveAddresses: readonly string[],
): RedirectFinding[] {
  if (!isRedirectPath(from) || from === '/') {
    return [
      toBlock(
        'redirect-address',
        position,
        'from',
        'The old address must be a /path of letters, digits, hyphens and :names',
      ),
    ]
  }
  const [first = ''] = toSegments(from)
  return [
    // A leading :name matches `cms` and every language prefix too.
    ...(first.startsWith(':') || RESERVED_FIRST_SEGMENTS.includes(first)
      ? [
          toBlock(
            'redirect-reserved',
            position,
            'from',
            'The CMS and the language prefixes cannot be redirected',
          ),
        ]
      : []),
    ...(isAddressTaken(from, position, redirects)
      ? [
          toBlock(
            'redirect-duplicate',
            position,
            'from',
            'Another redirect already takes this address',
          ),
        ]
      : []),
    ...(liveAddresses.some((address) => doPatternsOverlap(from, address))
      ? [
          toBlock(
            'redirect-live',
            position,
            'from',
            'A page of the site answers at this address',
          ),
        ]
      : []),
  ]
}

function findToFindings(
  { from, to }: SiteRedirect,
  position: number,
  redirects: readonly SiteRedirect[],
): RedirectFinding[] {
  if (to !== '/' && !isRedirectPath(to)) {
    return [
      toBlock(
        'redirect-address',
        position,
        'to',
        'The new address must be a /path of this site',
      ),
    ]
  }
  const fromParams = readParams(from)
  return [
    ...(readParams(to).some((param) => !fromParams.includes(param))
      ? [
          toBlock(
            'redirect-param',
            position,
            'to',
            'The new address uses a :name the old address does not have',
          ),
        ]
      : []),
    ...(doPatternsOverlap(from, to) ||
    [...redirects, ...BUILT_IN_REDIRECTS].some((other) =>
      doPatternsOverlap(other.from, to),
    )
      ? [
          toBlock(
            'redirect-chain',
            position,
            'to',
            'The new address is itself redirected: point to the final page',
          ),
        ]
      : []),
  ]
}

/** Every reason a list of redirects cannot be published; empty when it can. */
export function findRedirectProblems(
  redirects: readonly SiteRedirect[],
  liveAddresses: readonly string[],
): RedirectFinding[] {
  return [
    ...(redirects.length > SITE_SETTINGS_LIMITS.redirects
      ? [toBlock('redirect-limit', 0, 'from', 'Too many redirects')]
      : []),
    ...redirects.flatMap((redirect, position) => [
      // Each names the address it is about, as it was written.
      ...findFromFindings(redirect, position, redirects, liveAddresses).map(
        (finding) => ({
          ...finding,
          address: redirect.from,
        }),
      ),
      ...findToFindings(redirect, position, redirects).map((finding) => ({
        ...finding,
        address: redirect.to,
      })),
    ]),
  ]
}

export function redirectRule(
  snapshot: Snapshot,
  pages: LivePages,
): RedirectFinding[] {
  return snapshot.collection === 'siteSettings'
    ? findRedirectProblems(snapshot.fields.redirects, toLiveAddresses(pages))
    : []
}
