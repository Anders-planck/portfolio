import { expect, test } from 'vitest'

import { toRowStatus } from '../../entities/project/to-row-status'
import { toRowChecks, toRowPeriod } from './project-row-facts'

test.each([
  ['draft', 'public', true, 'Mai pubblicato · Nascosto'],
  ['changed', 'reserved', true, 'Modificato · Riservato · Nascosto'],
  ['published', 'public', true, 'Nascosto'],
  ['published', 'reserved', true, 'Riservato · Nascosto'],
  ['published', 'reserved', false, 'Riservato'],
  ['published', 'public', false, 'Pubblicato'],
] as const)(
  'a %s %s project (hidden: %s) says «%s»',
  (publication, visibility, isHidden, label) => {
    expect(toRowStatus({ publication, visibility, isHidden }).label).toBe(label)
  },
)

test('a year alone stays a year, a month opens a period', () => {
  const startedOn = { year: 2026, month: null }

  expect(toRowPeriod({ startedOn, endedOn: null })).toBe('2026')
  expect(
    toRowPeriod({ startedOn: { year: 2026, month: 3 }, endedOn: null }),
  ).toBe('mar 2026 — oggi')
  expect(
    toRowPeriod({
      startedOn: { year: 2025, month: null },
      endedOn: { year: 2026, month: null },
    }),
  ).toBe('2025–2026')
  expect(
    toRowPeriod({
      startedOn: { year: 2025, month: 8 },
      endedOn: { year: 2025, month: 10 },
    }),
  ).toBe('ago–ott 2025')
})

test('one warning is singular', () => {
  expect(toRowChecks({ blockCount: 0, warnCount: 1 })).toBe('1 avviso')
  expect(toRowChecks({ blockCount: 0, warnCount: 2 })).toBe('2 avvisi')
  expect(toRowChecks({ blockCount: 0, warnCount: 0 })).toBeNull()
})
