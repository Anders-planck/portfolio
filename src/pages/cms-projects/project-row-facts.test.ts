import { expect, test } from 'vitest'

import { toRowStatus } from '../../entities/project/to-row-status'
import { toRowChecks, toRowPeriod } from './project-row-facts'

test('what is not live comes before hidden and reserved', () => {
  const row = { visibility: 'public', isHidden: true } as const

  expect(toRowStatus({ ...row, publication: 'draft' }).label).toBe(
    'Mai pubblicato',
  )
  expect(toRowStatus({ ...row, publication: 'published' }).label).toBe(
    'Nascosto',
  )
})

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
