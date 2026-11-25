import { describe, expect, test } from 'vitest'

import {
  createReservedTermMatcher,
  findFieldsWithReservedTerms,
  hashReservedTerm,
  NO_RESERVED_TERMS,
} from './matcher'

// Synthetic salt and terms: real ones never appear in the repo.
const SALT = 'a-test-salt-that-is-at-least-thirty-two-bytes'

function toHash(term: string, salt = SALT) {
  const outcome = hashReservedTerm(salt, term)
  if (outcome.kind !== 'hash') {
    throw new Error(`"${term}" was refused`)
  }
  return outcome.hash
}

describe('hashReservedTerm', () => {
  test('the hash is a SHA-256 hex digest and never the term', () => {
    const hash = toHash('Quuxbrand')

    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).not.toContain('quuxbrand')
  })

  test('two spellings of a term have one hash; another salt another one', () => {
    expect(toHash('QUUX-brand')).toBe(toHash('quux brand'))
    expect(toHash('quuxbrand', `${SALT}-other`)).not.toBe(toHash('quuxbrand'))
  })

  test('a term that cannot be stored is refused, not hashed', () => {
    expect(hashReservedTerm(SALT, '...')).toEqual({
      kind: 'refused',
      reason: 'empty',
    })
  })
})

describe('createReservedTermMatcher', () => {
  const matcher = createReservedTermMatcher(SALT, [
    toHash('quuxbrand'),
    toHash('zorp widget'),
  ])

  test('finds a stored term however it is written', () => {
    expect(matcher.hasTermIn('Built at Qüüxbrand.')).toBe(true)
    expect(matcher.hasTermIn('the ZorpWidgets team')).toBe(true)
  })

  test('text without a stored term passes', () => {
    expect(matcher.hasTermIn('Built a design system for a bank.')).toBe(false)
  })

  test('hashes of another salt never match', () => {
    const otherSalt = createReservedTermMatcher(`${SALT}-other`, [
      toHash('quuxbrand'),
    ])

    expect(otherSalt.hasTermIn('quuxbrand')).toBe(false)
  })

  test('with no terms nothing is found', () => {
    expect(NO_RESERVED_TERMS.hasTermIn('quuxbrand')).toBe(false)
  })
})

describe('findFieldsWithReservedTerms', () => {
  test('names each field and locale with a term once, never the term', () => {
    const matcher = createReservedTermMatcher(SALT, [toHash('quuxbrand')])

    expect(
      findFieldsWithReservedTerms(matcher, [
        { field: 'title', locale: 'it', text: 'Quuxbrand e Quuxbrand' },
        { field: 'body', locale: 'it', text: 'quuxbrand' },
        { field: 'body', locale: 'it', text: 'ancora quuxbrand' },
        { field: 'body', locale: 'en', text: 'nothing here' },
        { field: 'slug', locale: null, text: 'quuxbrand-launch' },
      ]),
    ).toEqual([
      { field: 'title', locale: 'it' },
      { field: 'body', locale: 'it' },
      { field: 'slug', locale: null },
    ])
  })
})
