import { expect, test } from 'vitest'

import { isCountTyped } from './count-draft'

const EMPTY_COUNT = {
  value: null,
  countedOn: '2026-12-22',
  evidence: '',
} as const

test('an empty count of today is not typed', () => {
  expect(isCountTyped(EMPTY_COUNT, '2026-12-22')).toBe(false)
})

test('a figure, a proof or another day is typed', () => {
  expect(isCountTyped({ ...EMPTY_COUNT, value: 0 }, '2026-12-22')).toBe(true)
  expect(isCountTyped({ ...EMPTY_COUNT, evidence: 'ls' }, '2026-12-22')).toBe(
    true,
  )
  expect(
    isCountTyped({ ...EMPTY_COUNT, countedOn: '2026-12-21' }, '2026-12-22'),
  ).toBe(true)
})
