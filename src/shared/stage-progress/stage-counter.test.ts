import { expect, test } from 'vitest'

import { toCounterText, toStagePercent } from './stage-counter'

test('the progress counts in whole percent, rounded', () => {
  expect(toStagePercent(0.004)).toBe(0)
  expect(toStagePercent(0.335)).toBe(34)
  expect(toStagePercent(1)).toBe(100)
})

test('the counter shows three digits out of 100', () => {
  expect(toCounterText(0)).toBe('000 / 100')
  expect(toCounterText(7)).toBe('007 / 100')
  expect(toCounterText(100)).toBe('100 / 100')
})
