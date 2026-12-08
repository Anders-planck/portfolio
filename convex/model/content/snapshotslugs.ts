import type { LocalizedSlug } from './localizedslug'
import type { Snapshot } from './snapshot'

/**
 * The per-language addresses a project or a note holds in its own copy
 * (pure; resolution 19): one entry per language that has a slug. `key` is
 * the project's key or the note's slug, the address it has without one. Any
 * other document holds none.
 */
export function toLocalizedSlugsOfSnapshot(
  snapshot: Snapshot,
): LocalizedSlug[] {
  if (snapshot.collection === 'project') {
    return toEntries('project', snapshot.key, snapshot.content)
  }
  if (snapshot.collection === 'note') {
    return toEntries('note', snapshot.fields.slug, snapshot.content)
  }
  return []
}

function toEntries(
  kind: LocalizedSlug['kind'],
  key: string,
  content: readonly { locale: LocalizedSlug['locale']; seoSlug: string }[],
): LocalizedSlug[] {
  return content
    .filter(({ seoSlug }) => seoSlug !== '')
    .map(({ locale, seoSlug }) => ({ kind, key, locale, slug: seoSlug }))
}
