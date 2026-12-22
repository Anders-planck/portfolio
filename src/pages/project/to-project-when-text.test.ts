import { expect, test } from 'vitest'

import { toProjectWhenText } from './to-project-when-text'

const month = (year: number, value: number | null) => ({ year, month: value })

test('months of one year share it, whole years are joined by a dash', () => {
  const when = (
    startedOn: ReturnType<typeof month>,
    endedOn: ReturnType<typeof month>,
  ) => toProjectWhenText({ startedOn, endedOn }, 'it', 'oggi')

  expect(when(month(2025, 8), month(2025, 10))).toBe('ago–ott 2025')
  expect(when(month(2025, 10), month(2025, 10))).toBe('ott 2025')
  expect(when(month(2025, null), month(2026, null))).toBe('2025–2026')
  expect(when(month(2026, null), month(2026, null))).toBe('2026')
  expect(when(month(2025, 11), month(2026, 2))).toBe('nov 2025–feb 2026')
})

test('a project still going on reads as a step does', () => {
  expect(
    toProjectWhenText(
      { startedOn: month(2026, 3), endedOn: null },
      'it',
      'oggi',
    ),
  ).toBe('mar 2026 — oggi')
})
