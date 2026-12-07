import { expect, test } from 'vitest'

import { applyLocaleEdit } from './localeedit'

const EMPTY = { title: '', line: '' }

test('a locale saved for the first time starts from the empty values', () => {
  expect(
    applyLocaleEdit([], { locale: 'en', content: { title: 'SDK' } }, EMPTY),
  ).toEqual([{ locale: 'en', title: 'SDK', line: '' }])
})

test('an edit changes only its fields of its locale', () => {
  const records = [
    { locale: 'it' as const, title: 'Titolo', line: 'Riga' },
    { locale: 'en' as const, title: 'Title', line: 'Line' },
  ]
  expect(
    applyLocaleEdit(records, { locale: 'en', content: { line: 'New' } }, EMPTY),
  ).toEqual([
    { locale: 'it', title: 'Titolo', line: 'Riga' },
    { locale: 'en', title: 'Title', line: 'New' },
  ])
})
