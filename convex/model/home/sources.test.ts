import { expect, test } from 'vitest'

import { pickFirstTranslation, toRenderingLocales } from './sources'

test('the first asked locale a document has wins', () => {
  const records = [
    { locale: 'it' as const, title: 'Italiano' },
    { locale: 'en' as const, title: 'English' },
  ]
  expect(pickFirstTranslation(records, ['de', 'en', 'it'])?.title).toBe(
    'English',
  )
  expect(pickFirstTranslation(records, ['de', 'fr'])).toBeNull()
})

test('Home renders in at least one locale, each asked once', () => {
  expect(toRenderingLocales(['en', 'it'])).toEqual(['en', 'it'])
  expect(() => toRenderingLocales([])).toThrow()
  expect(() => toRenderingLocales(['it', 'it'])).toThrow()
})
