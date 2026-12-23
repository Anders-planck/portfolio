import { findMediaReferences } from '../media/references'
import {
  type FieldText,
  findFieldsWithReservedTerms,
} from '../reserved/matcher'
import type { RuleContext } from './rulecontext'
import type { Snapshot } from './snapshot'
import { toTextFieldsFromSnapshot } from './textfields'

/**
 * The reserved-term rule (ADR 0009), always blocking: every text of the
 * document in every locale (prose, titles, slugs, addresses, SEO), plus the
 * file name and alt text of each media it points at. A finding names the
 * field and locale, never the term, so not even the CMS shows it again.
 * Same finding shape as `rules.ts`, without importing it (see
 * `numeralrule.ts`).
 */
export function reservedTermRule(snapshot: Snapshot, context: RuleContext) {
  const texts = [
    ...toTextFieldsFromSnapshot(snapshot),
    ...toMediaTextsFromSnapshot(snapshot, context),
  ]
  return findFieldsWithReservedTerms(context.reservedTerms, texts).map(
    ({ field, locale }) => ({
      rule: 'reserved-term' as const,
      severity: 'block' as const,
      field,
      locale,
      message: 'This field holds a reserved term',
    }),
  )
}

/** A media's name and alt count as the text of the field that shows it. */
function toMediaTextsFromSnapshot(
  snapshot: Snapshot,
  { media }: RuleContext,
): FieldText[] {
  return findMediaReferences(snapshot).flatMap(({ mediaId, field, locale }) => {
    const shown = media.get(mediaId)
    if (shown === undefined) {
      return []
    }
    const alts = [...shown.altByLocale]
      .filter(([altLocale]) => locale === null || altLocale === locale)
      .map(([altLocale, alt]) => ({ field, locale: altLocale, text: alt }))
    return [{ field, locale, text: shown.fileName }, ...alts]
  })
}
