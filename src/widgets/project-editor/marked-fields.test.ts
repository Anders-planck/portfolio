import { expect, test } from 'vitest'

import { isMarkedFinding } from './marked-fields'

const BLOCK = {
  collection: 'project',
  key: 'expo',
  rule: 'free-numeral',
  severity: 'block',
  field: 'problemTitle',
  locale: 'it',
  message: 'x',
} as const

test('a block on a marked field, in the locale being edited, is marked', () => {
  expect(isMarkedFinding(BLOCK, 'it')).toBe(true)
})

test('a warning, another locale or a field the editor does not mark is not', () => {
  expect(isMarkedFinding({ ...BLOCK, severity: 'warn' }, 'it')).toBe(false)
  expect(isMarkedFinding(BLOCK, 'en')).toBe(false)
  expect(isMarkedFinding({ ...BLOCK, field: 'subtitle' }, 'it')).toBe(false)
})
