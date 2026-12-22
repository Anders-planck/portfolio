import { describe, expect, test } from 'vitest'

import {
  isSlug,
  type LocalizedSlug,
  toUsableLocalizedSlugs,
} from './localizedslug'

test.each(['ab', 'bussola', 'a-2-b', 'a'.repeat(64)])(
  '%s is a slug',
  (slug) => {
    expect(isSlug(slug)).toBe(true)
  },
)

test.each(['', 'a', 'A-b', 'a--b', '-ab', 'ab-', 'a b', 'a'.repeat(65)])(
  '"%s" is not a slug',
  (slug) => {
    expect(isSlug(slug)).toBe(false)
  },
)

describe('usable addresses', () => {
  const first: LocalizedSlug = {
    kind: 'project',
    key: 'bussola',
    locale: 'en',
    slug: 'compass',
  }

  test.each<[string, LocalizedSlug]>([
    ['an address already held', { ...first, key: 'faro' }],
    ['a second address for one document', { ...first, slug: 'needle' }],
    ['a malformed slug', { ...first, key: 'faro', slug: 'Bad Slug' }],
  ])('%s is left out', (_, entry) => {
    expect(toUsableLocalizedSlugs([first, entry])).toEqual([first])
  })

  test.each<[string, LocalizedSlug]>([
    ['another language', { ...first, locale: 'fr' }],
    ['another kind', { ...first, kind: 'note' }],
  ])('the same slug in %s is kept', (_, entry) => {
    expect(toUsableLocalizedSlugs([first, entry])).toEqual([first, entry])
  })
})
