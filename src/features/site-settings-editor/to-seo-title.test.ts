import { expect, test } from 'vitest'

import { toSeoTitle } from './to-seo-title'

test('the written title wins, and the example fills its placeholder', () => {
  expect(toSeoTitle('', '{title} · Sito')).toBe('Titolo · Sito')
  expect(toSeoTitle('{title} | Io', '{title} · Sito', 'LECO')).toBe('LECO | Io')
})
