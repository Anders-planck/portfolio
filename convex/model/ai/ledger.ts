import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { toMonthStartMs } from './cost'

/**
 * The assistant's ledger (README): one row that the budget check and the
 * status read, so neither reads a month of suggestions. Only the owner's
 * commands and the running action's reports change it.
 */

export interface LedgerTotals {
  /** What this month's finished runs cost: an estimate from the tokens reported. */
  spentUsd: number
  /** The worst case of runs that are going, set aside from the budget. */
  reservedUsd: number
  /** Runs started this month. */
  requestCount: number
  /** Proposals ready and waiting for the owner. */
  pendingCount: number
}

const EMPTY_TOTALS: LedgerTotals = {
  spentUsd: 0,
  reservedUsd: 0,
  requestCount: 0,
  pendingCount: 0,
}

/** Amounts below this are rounding left over from adding and taking away. */
const NEGLIGIBLE_USD = 1e-12

/** The totals of the month `now` is in: a new month starts the spend and the count again. */
export function toLedgerTotals(
  row: (LedgerTotals & { monthStartMs: number }) | null,
  now: number,
): LedgerTotals {
  if (row === null) {
    return EMPTY_TOTALS
  }
  const { spentUsd, reservedUsd, requestCount, pendingCount } = row
  return row.monthStartMs === toMonthStartMs(now)
    ? { spentUsd, reservedUsd, requestCount, pendingCount }
    : { spentUsd: 0, reservedUsd, requestCount: 0, pendingCount }
}

function toAtLeastZero(amount: number): number {
  return amount < NEGLIGIBLE_USD ? 0 : amount
}

/** The totals once `change` (amounts to add, or take away) is applied; none goes below zero. */
export function toChangedTotals(
  totals: LedgerTotals,
  change: Partial<LedgerTotals>,
): LedgerTotals {
  return {
    spentUsd: toAtLeastZero(totals.spentUsd + (change.spentUsd ?? 0)),
    reservedUsd: toAtLeastZero(totals.reservedUsd + (change.reservedUsd ?? 0)),
    requestCount: Math.max(0, totals.requestCount + (change.requestCount ?? 0)),
    pendingCount: Math.max(0, totals.pendingCount + (change.pendingCount ?? 0)),
  }
}

function findLedgerRow(ctx: QueryCtx) {
  return ctx.db.query('aiLedger').first()
}

export async function readLedger(
  ctx: QueryCtx,
  now: number,
): Promise<LedgerTotals> {
  return toLedgerTotals(await findLedgerRow(ctx), now)
}

/** Adds `change` to the ledger of the month `now` is in. */
export async function changeLedger(
  ctx: MutationCtx,
  change: Partial<LedgerTotals>,
  now: number,
): Promise<void> {
  const row = await findLedgerRow(ctx)
  const next = {
    monthStartMs: toMonthStartMs(now),
    ...toChangedTotals(toLedgerTotals(row, now), change),
  }
  if (row === null) {
    await ctx.db.insert('aiLedger', next)
    return
  }
  await ctx.db.patch(row._id, next)
}
