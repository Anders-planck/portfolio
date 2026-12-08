import { type Infer, v } from 'convex/values'

import type { Locale } from '../content/locales'
import type { Snapshot } from '../content/snapshot'
import { SOURCE_LOCALE, toTranslationFields } from './fields'
import {
  toTranslationState,
  type TranslationMark,
  type TranslationState,
} from './status'

/** One translated field: the Italian, the locale's text and where it stands. */
export const translationRowValidator = v.object({
  field: v.string(),
  source: v.string(),
  text: v.string(),
  state: v.union(
    v.literal('missing'),
    v.literal('to-review'),
    v.literal('stale'),
    v.literal('reviewed'),
  ),
})
export type TranslationRow = Infer<typeof translationRowValidator>

/** How many fields of a document are in each state in one locale. */
export const translationTallyValidator = v.object({
  total: v.number(),
  missing: v.number(),
  toReview: v.number(),
  stale: v.number(),
  reviewed: v.number(),
})
export type TranslationTally = Infer<typeof translationTallyValidator>

/**
 * The fields of a document in `locale` (pure): one row for every field
 * written in Italian, in Italian order, with the locale's text for it (empty
 * when it has none) and its state. A field only the locale has is not a row:
 * there is nothing to translate it from.
 */
export function toTranslationRows(
  snapshot: Snapshot,
  locale: Locale,
  marks: readonly TranslationMark[],
): TranslationRow[] {
  const texts = new Map(
    toTranslationFields(snapshot, locale).map(({ field, text }) => [
      field,
      text,
    ]),
  )
  return toTranslationFields(snapshot, SOURCE_LOCALE)
    .filter(({ text }) => text.trim() !== '')
    .map(({ field, text: source }) => {
      const text = texts.get(field) ?? ''
      const state: TranslationState = toTranslationState({
        source,
        text,
        mark: marks.find((mark) => mark.field === field),
      })
      return { field, source, text, state }
    })
}

export function toTranslationTally(
  rows: readonly TranslationRow[],
): TranslationTally {
  const count = (state: TranslationState) =>
    rows.filter((row) => row.state === state).length
  return {
    total: rows.length,
    missing: count('missing'),
    toReview: count('to-review'),
    stale: count('stale'),
    reviewed: count('reviewed'),
  }
}
