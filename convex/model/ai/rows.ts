import type { Doc } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'
import { toMonthStartMs } from './cost'
import { MAX_SUGGESTION_ROWS } from './tables'

/** Every suggestion of a document (`collection/key` or `media/<id>`), oldest first. */
export function findSuggestionsOfDocument(
  ctx: QueryCtx,
  documentPath: string,
): Promise<Doc<'aiSuggestions'>[]> {
  return ctx.db
    .query('aiSuggestions')
    .withIndex('by_document_path', (query) =>
      query.eq('documentPath', documentPath),
    )
    .take(MAX_SUGGESTION_ROWS)
}

/** The suggestions started this month (UTC): what its budget is spent on. */
export function findSuggestionsOfMonth(
  ctx: QueryCtx,
  now: number,
): Promise<Doc<'aiSuggestions'>[]> {
  return ctx.db
    .query('aiSuggestions')
    .withIndex('by_created_at', (query) =>
      query.gte('createdAt', toMonthStartMs(now)),
    )
    .collect()
}

/** What this month's runs cost so far (running ones count when they finish). */
export function toSpentUsd(rows: readonly Doc<'aiSuggestions'>[]): number {
  return rows.reduce((total, row) => total + row.estimatedCostUsd, 0)
}
