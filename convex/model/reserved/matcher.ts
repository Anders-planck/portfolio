import { hmac } from '@noble/hashes/hmac.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'

import type { Locale } from '../content/locales'
import {
  type ReservedTermForm,
  toReservedForms,
  toReservedTermForm,
} from './normalize'

/**
 * Hashing and matching reserved terms (pure, ADR 0009). A term is stored as
 * the salted SHA-256 (HMAC-SHA256 keyed by `RESERVED_TERMS_SALT`) of its
 * normalized form; text matches when one of its forms hashes to a stored
 * hash. Synchronous hashing keeps a publish of many documents, and the
 * editor queries that re-run on every save, inside Convex's time limits.
 */

export interface ReservedTermMatcher {
  hasTermIn: (text: string) => boolean
}

export const NO_RESERVED_TERMS: ReservedTermMatcher = {
  hasTermIn: () => false,
}

export type ReservedTermHash =
  | { kind: 'hash'; hash: string }
  | Extract<ReservedTermForm, { kind: 'refused' }>

export function hashReservedTerm(salt: string, term: string): ReservedTermHash {
  const outcome = toReservedTermForm(term)
  return outcome.kind === 'form'
    ? { kind: 'hash', hash: hashForm(utf8ToBytes(salt), outcome.form) }
    : outcome
}

export function createReservedTermMatcher(
  salt: string,
  hashes: readonly string[],
): ReservedTermMatcher {
  const key = utf8ToBytes(salt)
  const stored = new Set(hashes)
  // One request reads the same words in many fields and locales.
  const hashByForm = new Map<string, string>()
  const isStoredForm = (form: string) => {
    const hash = hashByForm.get(form) ?? hashForm(key, form)
    hashByForm.set(form, hash)
    return stored.has(hash)
  }
  return {
    hasTermIn: (text) => [...toReservedForms(text)].some(isStoredForm),
  }
}

export interface FieldText {
  field: string
  locale: Locale | null
  text: string
}

export interface FieldWithReservedTerm {
  field: string
  locale: Locale | null
}

/**
 * The fields (with their locale) whose text holds a reserved term, each
 * once. It says where, never which term: the owner never sees one again.
 */
export function findFieldsWithReservedTerms(
  matcher: ReservedTermMatcher,
  texts: readonly FieldText[],
): FieldWithReservedTerm[] {
  const places = texts
    .filter(({ text }) => matcher.hasTermIn(text))
    .map(({ field, locale }) => ({ field, locale }))
  return places.filter(
    (place, index) =>
      places.findIndex(
        (earlier) =>
          earlier.field === place.field && earlier.locale === place.locale,
      ) === index,
  )
}

function hashForm(key: Uint8Array, form: string): string {
  return bytesToHex(hmac(sha256, key, utf8ToBytes(form)))
}
