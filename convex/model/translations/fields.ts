import type { Locale } from '../content/locales'
import { toProseFieldsFromSnapshot } from '../content/prose'
import type { Snapshot } from '../content/snapshot'

/** Italian is the source every translation follows (PLAN: copy is Italian first). */
export const SOURCE_LOCALE: Locale = 'it'

/** One piece of copy of a document in one locale: its path and its text. */
export interface TranslationField {
  field: string
  text: string
}

/**
 * The copy of a document in one locale, field by field (pure): the prose
 * fields the rules read, named as they are everywhere else (`title`,
 * `stats.0.label`, `chapters.hero.title`: a chapter or a face by its key, so
 * a locale that lacks one never shifts the others). A note's body is one
 * field holding the Markdown as written, not its parsed paragraphs. A
 * locale the document has no record in has no fields.
 */
export function toTranslationFields(
  snapshot: Snapshot,
  locale: Locale,
): TranslationField[] {
  if (!snapshot.content.some((entry) => entry.locale === locale)) {
    return []
  }
  const prose = toProseFieldsFromSnapshot(snapshot)
    .filter((entry) => entry.locale === locale)
    .map(({ field, text }) => ({ field, text }))
  if (snapshot.collection !== 'note') {
    return prose
  }
  const note = snapshot.content.find((entry) => entry.locale === locale)
  return [
    ...prose.filter(({ field }) => field !== 'body'),
    { field: 'body', text: note?.body ?? '' },
  ]
}
