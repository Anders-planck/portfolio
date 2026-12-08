import { expect, test } from 'vitest'

import { toFallbackLocales } from './pick-translation'

test('the fallbacks of a locale never include itself', () => {
  expect(toFallbackLocales('fr')).toEqual(['en', 'it'])
  expect(toFallbackLocales('en')).toEqual(['it'])
  expect(toFallbackLocales('it')).toEqual(['en'])
})
