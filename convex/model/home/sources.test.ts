import { expect, test } from 'vitest'

import { toRenderingLocales } from './sources'

test('Home renders in at least one locale, each asked once', () => {
  expect(toRenderingLocales(['en', 'it'])).toEqual(['en', 'it'])
  expect(() => toRenderingLocales([])).toThrow()
  expect(() => toRenderingLocales(['it', 'it'])).toThrow()
})
