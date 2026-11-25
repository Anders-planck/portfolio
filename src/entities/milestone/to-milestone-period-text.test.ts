import { expect, test } from 'vitest'

import { toMilestonePeriodText } from './to-milestone-period-text'

test('a step still going on ends with the ongoing label (mockup Home)', () => {
  expect(
    toMilestonePeriodText(
      { startedOn: { year: 2026, month: 3 }, endedOn: null },
      'it',
      'oggi',
    ),
  ).toBe('mar 2026 — oggi')
})

test('months are named in the page locale', () => {
  expect(
    toMilestonePeriodText(
      {
        startedOn: { year: 2023, month: 1 },
        endedOn: { year: 2026, month: 2 },
      },
      'en',
      'today',
    ),
  ).toBe('Jan 2023 — Feb 2026')
})

test('a step dated by years only shows the years', () => {
  expect(
    toMilestonePeriodText(
      {
        startedOn: { year: 2020, month: null },
        endedOn: { year: 2025, month: null },
      },
      'it',
      'oggi',
    ),
  ).toBe('2020 — 2025')
})
