import { expect, test } from 'vitest'

import { toCtaHref } from './to-cta-href'

test('a site path goes to that page in the reader locale', () => {
  expect(toCtaHref('/lavori', 'it')).toBe('/lavori')
  expect(toCtaHref('/lavori', 'en')).toBe('/en/lavori')
})

test('other addresses stay as they are', () => {
  expect(toCtaHref('mailto:me@example.com', 'en')).toBe('mailto:me@example.com')
  expect(toCtaHref('https://github.com/x', 'fr')).toBe('https://github.com/x')
  expect(toCtaHref('//cdn.example.com', 'de')).toBe('//cdn.example.com')
})
