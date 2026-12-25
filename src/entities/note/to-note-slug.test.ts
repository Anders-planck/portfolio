import { expect, test } from 'vitest'

import { toNoteSlug } from './to-note-slug'

test.each([
  ['Cosa cerco nel codice di un agente', 'cosa-cerco-nel-codice-di-un-agente'],
  ['Perché è già così?', 'perche-e-gia-cosi'],
  ['  L’agente, 2 volte!  ', 'l-agente-2-volte'],
])('the title «%s» gives the slug «%s»', (title, slug) => {
  expect(toNoteSlug(title)).toBe(slug)
  // The note's slug rule (`SLUG_PATTERN`).
  expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
})

test('a long title is cut at its last whole word within 64 characters', () => {
  const slug = toNoteSlug(
    'Expo Mutual TLS: certificato client per iOS e Android con la stessa API',
  )

  expect(slug).toBe(
    'expo-mutual-tls-certificato-client-per-ios-e-android-con-la',
  )
})

test('a word that ends at the 64th character is kept whole', () => {
  const words = `${'a'.repeat(60)} bcd`

  expect(toNoteSlug(`${words} efgh`)).toBe(`${'a'.repeat(60)}-bcd`)
})

test('a first word over 64 characters is cut at 64', () => {
  expect(toNoteSlug(`${'a'.repeat(70)} fine`)).toBe('a'.repeat(64))
})

test('a title of one character is left to the slug rule', () => {
  expect(toNoteSlug('A')).toBe('a')
})

test('a title without words gives no slug', () => {
  expect(toNoteSlug(' ?! ')).toBe('')
})
