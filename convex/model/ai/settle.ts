import type { Doc } from '../../_generated/dataModel'
import type { MutationCtx } from '../../_generated/server'
import { type RunUsage, toEstimatedCostUsd } from './cost'
import { changeLedger } from './ledger'

/**
 * Closing the books of a run (README): what was set aside when it started is
 * given back and what it really used is charged, once. A row whose reserve is
 * 0 has been settled, so a report that comes twice changes nothing.
 */

/** Whether the row's run is still going (or its end has not been reported). */
export function isInFlight(row: Doc<'aiSuggestions'>): boolean {
  return row.reservedCostUsd > 0
}

/** What a settled row holds, to be written with the rest of its patch. */
export interface SettledPatch {
  inputTokens: number
  outputTokens: number
  estimatedCostUsd: number
  reservedCostUsd: 0
}

/** Settles the row's run against the ledger and answers what its row then holds. */
export async function settleRun(
  ctx: MutationCtx,
  request: { row: Doc<'aiSuggestions'>; usage: RunUsage },
  now: number,
): Promise<SettledPatch> {
  const { row, usage } = request
  const cost = toEstimatedCostUsd(row.model, usage)
  await changeLedger(
    ctx,
    { reservedUsd: -row.reservedCostUsd, spentUsd: cost },
    now,
  )
  return {
    inputTokens: row.inputTokens + usage.inputTokens,
    outputTokens: row.outputTokens + usage.outputTokens,
    estimatedCostUsd: row.estimatedCostUsd + cost,
    reservedCostUsd: 0,
  }
}
