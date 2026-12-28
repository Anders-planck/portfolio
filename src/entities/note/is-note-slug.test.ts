import { expect, test } from 'vitest'

import { isNoteSlug } from './is-note-slug'

test('lowercase words joined by hyphens are a slug, of any length', () => {
  expect(isNoteSlug('a')).toBe(true)
  expect(isNoteSlug('review-agenti-2')).toBe(true)
})

test('capitals, spaces, stray hyphens and nothing are not', () => {
  for (const slug of ['Non-va', 'non va', '-non', 'non-', 'non--va', '']) {
    expect(isNoteSlug(slug)).toBe(false)
  }
})
