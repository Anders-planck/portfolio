import { expect, test } from 'vitest'

import { toFindingSentence } from './to-finding-text'

test('a missing title says its language', () => {
  expect(
    toFindingSentence({ rule: 'project-title', field: 'title', locale: 'it' }),
  ).toBe('Manca il titolo · italiano.')
  expect(
    toFindingSentence({ rule: 'note-title', field: 'title', locale: 'en' }),
  ).toBe('Manca il titolo · inglese.')
})

test('a missing summary says its language', () => {
  expect(
    toFindingSentence({ rule: 'note-summary', field: 'summary', locale: 'it' }),
  ).toBe('Manca la sintesi · italiano.')
})

test('a missing Profile text says its field and language', () => {
  expect(
    toFindingSentence({
      rule: 'profile-text',
      field: 'subtitle',
      locale: 'it',
    }),
  ).toBe('Manca il testo · Sottotitolo · italiano.')
})

test('a page with no visible chapter says only that', () => {
  expect(
    toFindingSentence({
      rule: 'page-chapters',
      field: 'chapters',
      locale: null,
    }),
  ).toBe('La pagina non ha capitoli visibili.')
})

test('any other finding says its words, then where', () => {
  expect(
    toFindingSentence({ rule: 'placeholder', field: 'title', locale: 'it' }),
  ).toBe(
    'C’è un segnaposto tra parentesi quadre: scrivi il testo vero. Titolo · italiano.',
  )
})
