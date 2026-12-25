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

test('a title without words gives no slug', () => {
  expect(toNoteSlug(' ?! ')).toBe('')
})
