import { isSafeHref } from '../notes/inline'
import type { Locale } from './locales'
import type { Snapshot } from './snapshot'

/**
 * Addresses a visitor can follow must be safe (pure): a web or mail address,
 * an anchor, or a site path (never `javascript:`, `data:` or `//host`). It
 * covers the calls to action of a page's chapters, the Profile's links and a
 * project's repository, npm and live addresses.
 * Same finding shape as `rules.ts`, without importing it (see `numeralrule.ts`).
 */
export function hrefRule(snapshot: Snapshot) {
  return toAddressesFromSnapshot(snapshot)
    .filter(({ href }) => !isSafeHref(href))
    .map(({ field, locale }) => ({
      rule: 'unsafe-address' as const,
      severity: 'block' as const,
      field,
      locale,
      message: 'This address cannot be followed: use https, mailto or a /path',
    }))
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
