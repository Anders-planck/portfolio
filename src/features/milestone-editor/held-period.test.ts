import { expect, test } from 'vitest'

import { toHeldPeriodText, toPeriodFromHeldText } from './held-period'

test.each([
  {
    startedOn: { year: 2023, month: 3 },
    endedOn: { year: 2019, month: 10 },
  },
  { startedOn: { year: 2025, month: 8 }, endedOn: { year: 2024, month: null } },
  { startedOn: { year: 2023, month: null }, endedOn: null },
])('a held period reads back as it was held', (period) => {
  expect(toPeriodFromHeldText(toHeldPeriodText(period))).toEqual(period)
})

test('a text with no start holds no period', () => {
  expect(toPeriodFromHeldText('')).toBeNull()
})
