// @vitest-environment happy-dom
import { expect, test } from 'vitest'

import { toEpochMsFromIsoDate, toTodayIsoDate } from './count-fields'

test('a day is counted at its midnight UTC', () => {
  expect(toEpochMsFromIsoDate('2026-11-23')).toBe(Date.UTC(2026, 10, 23))
})

test('today is a day, not an instant', () => {
  expect(toTodayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
})
