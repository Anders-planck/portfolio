import type { Locale } from '../content/locales'
import { toTextHash } from '../translations/status'
import APPROVED from './approved.json'

/**
 * The seed translations the owner approved (ADR 0006): one fingerprint per
 * translation, of its document, field, locale, Italian and text. Unlike
 * `review.json`, no test writes it: a fingerprint is added by hand, only
 * after the owner's yes to that text. The first 924 are the table of
 * 29 December 2026 (`review.json` sha256 d509c7bc…).
 */
const APPROVED_TRANSLATIONS = new Set<string>(APPROVED)

export interface SeedTranslation {
  document: string
  field: string
  locale: Exclude<Locale, 'it'>
  it: string
  text: string
}

export function toApprovalFingerprint(translation: SeedTranslation) {
  const { document, field, locale, it, text } = translation
  return toTextHash(JSON.stringify([document, field, locale, it, text]))
}

export function isApprovedTranslation(translation: SeedTranslation) {
  return APPROVED_TRANSLATIONS.has(toApprovalFingerprint(translation))
}
