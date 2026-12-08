import { expect, test } from 'vitest'

import { toChangedTotals, toLedgerTotals } from './ledger'

const NOV = Date.UTC(2026, 10, 15)
const DEC = Date.UTC(2026, 11, 2)
const ROW = {
  monthStartMs: Date.UTC(2026, 10, 1),
  spentUsd: 3,
  reservedUsd: 1,
  requestCount: 9,
  pendingCount: 2,
}

test('no row is an empty ledger', () => {
  expect(toLedgerTotals(null, NOV)).toEqual({
    spentUsd: 0,
    reservedUsd: 0,
    requestCount: 0,
    pendingCount: 0,
  })
})

test('a new month starts the spend and the count again but keeps what is still going', () => {
  expect(toLedgerTotals(ROW, NOV)).toMatchObject({ spentUsd: 3 })
  expect(toLedgerTotals(ROW, DEC)).toEqual({
    spentUsd: 0,
    reservedUsd: 1,
    requestCount: 0,
    pendingCount: 2,
  })
})

test('a change adds and takes away, and nothing goes below zero', () => {
  const totals = toLedgerTotals(ROW, NOV)

  expect(toChangedTotals(totals, { reservedUsd: -1, spentUsd: 0.5 })).toEqual({
    spentUsd: 3.5,
    reservedUsd: 0,
    requestCount: 9,
    pendingCount: 2,
  })
  expect(toChangedTotals(totals, { pendingCount: -5 }).pendingCount).toBe(0)
})
