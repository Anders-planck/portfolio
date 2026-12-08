import {
  type Locale,
  toLocaleFromPathname,
  toPathnameInLocale,
  toUnprefixedPathname,
} from '../../shared/i18n/locale'
import type { SiteSettings } from './site-settings-query-options'

/**
 * The address of a project or a note in each language (resolution 19):
 * `/en/lavori/compass` can be the project `bussola`, which `/lavori/bussola`
 * names in Italian. A document without an entry for a language keeps its own
 * key there. Pure over the published list.
 */
export type LocalizedSlugs = readonly SiteSettings['slugs'][number][]

export type AddressKind = 'project' | 'note'

/** The first path segment of each kind's pages. */
const SEGMENTS: Record<AddressKind, string> = {
  project: 'lavori',
  note: 'note',
}

function findSlug(
  slugs: LocalizedSlugs,
  target: { kind: AddressKind; key: string; locale: Locale },
): string | undefined {
  return slugs.find(
    (entry) =>
      entry.kind === target.kind &&
      entry.key === target.key &&
      entry.locale === target.locale,
  )?.slug
}

/** The path (without prefix) of a document in `locale`, its own slug there. */
export function toPathOfDocument(
  slugs: LocalizedSlugs,
  target: { kind: AddressKind; key: string },
  locale: Locale,
): string {
  const slug = findSlug(slugs, { ...target, locale }) ?? target.key
  return `/${SEGMENTS[target.kind]}/${encodeURIComponent(slug)}`
}

/**
 * The document an address in `locale` names, and the slug that address
 * should carry: the one the owner gave it there, else its key. An address
 * that is not the canonical one (the key of a document with its own slug)
 * differs from `canonicalSlug`, and the loader redirects it; so does an
 * address the document had before (`retired`).
 */
export function toDocumentFromAddress(
  slugs: LocalizedSlugs,
  target: { kind: AddressKind; slug: string; locale: Locale },
  retired: LocalizedSlugs = [],
): { key: string; canonicalSlug: string } {
  const own = [...slugs, ...retired].find(
    (entry) =>
      entry.kind === target.kind &&
      entry.locale === target.locale &&
      entry.slug === target.slug,
  )
  const key = own?.key ?? target.slug
  return {
    key,
    canonicalSlug:
      findSlug(slugs, { kind: target.kind, key, locale: target.locale }) ?? key,
  }
}

const DETAIL_PATTERN = /^\/(lavori|note)\/([^/]+)\/?$/

function readSlug(encoded: string): string | undefined {
  try {
    return decodeURIComponent(encoded)
  } catch {
    return undefined
  }
}

/**
 * The same page in another locale: a project's or note's page takes the
 * address it has there, any other page keeps its path.
 */
export function toPathnameOfPageInLocale(
  slugs: LocalizedSlugs,
  pathname: string,
  target: Locale,
): string {
  const [, segment, encodedSlug] =
    DETAIL_PATTERN.exec(toUnprefixedPathname(pathname)) ?? []
  const slug = encodedSlug === undefined ? undefined : readSlug(encodedSlug)
  if (segment === undefined || slug === undefined) {
    return toPathnameInLocale(pathname, target)
  }
  const kind: AddressKind = segment === SEGMENTS.project ? 'project' : 'note'
  const { key } = toDocumentFromAddress(slugs, {
    kind,
    slug,
    locale: toLocaleFromPathname(pathname),
  })
  return toPathnameInLocale(
    toPathOfDocument(slugs, { kind, key }, target),
    target,
  )
}
