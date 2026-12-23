import { isSafeHref } from '../notes/inline'
import type { Locale } from './locales'
import type { Snapshot } from './snapshot'

/**
 * Addresses a visitor can follow must be safe (pure): a web or mail address,
 * an anchor, or a site path (never `javascript:`, `data:` or `//host`). It
 * covers the calls to action of a page's chapters, the Profile's links and a
 * project's repository, npm and live addresses, and the Profile's email,
 * which may be left empty.
 * Same finding shape as `rules.ts`, without importing it (see `numeralrule.ts`).
 */
export function hrefRule(snapshot: Snapshot) {
  const unsafe = toAddressesFromSnapshot(snapshot)
    .filter(({ href }) => !isSafeHref(href))
    .map(({ field, locale }) => ({
      rule: 'unsafe-address' as const,
      severity: 'block' as const,
      field,
      locale,
      message: 'This address cannot be followed: use https, mailto or a /path',
    }))
  return [...unsafe, ...emailFindings(snapshot)]
}

/** One `@`, no spaces, a dot in the domain; the CMS field refuses the same. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function emailFindings(snapshot: Snapshot) {
  if (
    snapshot.collection !== 'profile' ||
    snapshot.fields.email === '' ||
    EMAIL.test(snapshot.fields.email)
  ) {
    return []
  }
  return [
    {
      rule: 'invalid-email' as const,
      severity: 'block' as const,
      field: 'email',
      locale: null,
      message: 'The email is not an address',
    },
  ]
}

interface WrittenAddress {
  field: string
  locale: Locale | null
  href: string
}

function toAddressesFromSnapshot(snapshot: Snapshot): WrittenAddress[] {
  switch (snapshot.collection) {
    case 'page':
      return snapshot.content.flatMap(({ locale, chapters }) =>
        chapters.flatMap(({ chapterKey, ctas }) =>
          ctas.map(({ href }, position) => ({
            field: `chapters.${chapterKey}.ctas.${String(position)}.href`,
            locale,
            href,
          })),
        ),
      )
    case 'profile':
      return snapshot.fields.links.map(({ href }, position) => ({
        field: `links.${String(position)}.href`,
        locale: null,
        href,
      }))
    case 'project':
      return Object.entries(snapshot.fields.links)
        .filter(([, href]) => href !== '')
        .map(([name, href]) => ({
          field: `links.${name}`,
          locale: null,
          href,
        }))
    default:
      return []
  }
}
