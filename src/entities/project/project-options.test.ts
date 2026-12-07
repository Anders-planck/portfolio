import { expect, test } from 'vitest'

import { findChoice, PROJECT_KINDS } from './project-options'

test('a value that names a choice gives that choice back', () => {
  expect(findChoice(PROJECT_KINDS, 'open-source')).toBe('open-source')
})

test('a value no choice has gives nothing back', () => {
  expect(findChoice(PROJECT_KINDS, 'unknown')).toBeUndefined()
  expect(findChoice(PROJECT_KINDS, '')).toBeUndefined()
})
