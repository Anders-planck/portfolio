import { expect, test } from 'vitest'

import { isSlug } from './is-slug'

test('lowercase words joined by hyphens, from 2 to 64 characters, are a slug', () => {
  expect(isSlug('expo-mutual-tls')).toBe(true)
  expect(isSlug('a1')).toBe(true)
  expect(isSlug('a'.repeat(64))).toBe(true)
})

test('capitals, spaces, loose hyphens and the wrong length are not', () => {
  for (const value of [
    'Non Va',
    'non va',
    '-expo',
    'expo-',
    'ex--po',
    'a',
    'a'.repeat(65),
  ]) {
    expect(isSlug(value), value).toBe(false)
  }
})
