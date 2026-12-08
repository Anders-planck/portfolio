import { type Infer, v } from 'convex/values'

import { type Locale, localeValidator } from './locales'

/**
 * The address a project or a note has in one language (resolution 19):
 * `/en/lavori/<slug>` can read differently from `/lavori/<slug>`. A document
 * without an entry for a language keeps its own address there. `key` is the
 * project's key or the note's slug (its address in Italian, as written).
 */
export const localizedSlugKindValidator = v.union(
  v.literal('project'),
  v.literal('note'),
)
export type LocalizedSlugKind = Infer<typeof localizedSlugKindValidator>

export const localizedSlugValidator = v.object({
  kind: localizedSlugKindValidator,
  key: v.string(),
  locale: localeValidator,
  slug: v.string(),
})
export type LocalizedSlug = Infer<typeof localizedSlugValidator>

export const MAX_LOCALIZED_SLUGS = 200

/** Lowercase words joined by hyphens, like a project key. */
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const MIN_SLUG_LENGTH = 2
export const MAX_SLUG_LENGTH = 64

export function isSlug(value: string): boolean {
  return (
    value.length >= MIN_SLUG_LENGTH &&
    value.length <= MAX_SLUG_LENGTH &&
    SLUG_PATTERN.test(value)
  )
}

/** An address a document has taken in `locale`: the same kind, language and slug. */
function isSameAddress(left: LocalizedSlug, right: LocalizedSlug): boolean {
  return (
    left.kind === right.kind &&
    left.locale === right.locale &&
    left.slug === right.slug
  )
}

/**
 * The entries that may be served (pure): a well-formed slug that no earlier
 * entry already holds in the same kind and language, and not a second
 * address for the same document in that language. Anything else is left
 * out, so a row written past `publish` can never make two pages share an
 * address.
 */
export function toUsableLocalizedSlugs(
  entries: readonly LocalizedSlug[],
): LocalizedSlug[] {
  return entries.filter(
    (entry, position) =>
      isSlug(entry.slug) &&
      entries
        .slice(0, position)
        .every(
          (earlier) =>
            !isSameAddress(earlier, entry) &&
            !(
              earlier.kind === entry.kind &&
              earlier.key === entry.key &&
              earlier.locale === entry.locale
            ),
        ),
  )
}

/** The slug of a document in `locale`: its own entry, else undefined. */
export function findLocalizedSlug(
  entries: readonly LocalizedSlug[],
  target: { kind: LocalizedSlugKind; key: string; locale: Locale },
): string | undefined {
  return entries.find(
    (entry) =>
      entry.kind === target.kind &&
      entry.key === target.key &&
      entry.locale === target.locale,
  )?.slug
}
