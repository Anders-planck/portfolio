import { expect, test } from 'vitest'

import { toMissingFieldIn } from './to-missing-field-in'

test.each([
  ['note-title', 'it', 'title'],
  ['note-summary', 'it', 'summary'],
  ['note-title', 'en', null],
  ['note-summary', 'en', null],
  ['note-body', 'it', null],
] as const)('%s in %s leads to %s', (rule, locale, field) => {
  expect(toMissingFieldIn({ rule, locale }, 'it')).toBe(field)
})
