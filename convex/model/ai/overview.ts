import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { readAiMonthlyBudgetUsd, readAiProviderSettings } from '../env'
import { toMonthStartMs } from './cost'
import { findSuggestionsOfDocument } from './rows'
import { MAX_SUGGESTION_ROWS, type SuggestionTarget } from './tables'
import { isSameTarget, toDocumentPathOfTarget } from './target'
import { suggestionViewValidator, toSuggestionView } from './views'

/**
 * What the CMS reads of the assistant: the status line every AI panel shows
 * (is it set up, what is spent of the budget), the suggestions of one target,
 * and the numbers Panoramica shows (resolution 15).
 */

export const aiStatusValidator = v.object({
  /** False while no model is set up: the panels then say so. */
  isConfigured: v.boolean(),
  budgetUsd: v.number(),
  spentUsd: v.number(),
  /** Proposals ready and waiting for the owner's decision. */
  pendingCount: v.number(),
  /** Runs started this month. */
  requestCount: v.number(),
})
export type AiStatus = Infer<typeof aiStatusValidator>

export async function readAiStatus(
  ctx: QueryCtx,
  now: number,
): Promise<AiStatus> {
  const thisMonth = await ctx.db
    .query('aiSuggestions')
    .withIndex('by_created_at', (query) =>
      query.gte('createdAt', toMonthStartMs(now)),
    )
    .take(MAX_SUGGESTION_ROWS)
  const pending = await ctx.db
    .query('aiSuggestions')
    .withIndex('by_status', (query) => query.eq('status', 'ready'))
    .take(MAX_SUGGESTION_ROWS)
  return {
    isConfigured: readAiProviderSettings() !== null,
    budgetUsd: readAiMonthlyBudgetUsd(),
    spentUsd: thisMonth.reduce((total, row) => total + row.estimatedCostUsd, 0),
    pendingCount: pending.length,
    requestCount: thisMonth.length,
  }
}

/** How many suggestions of one target the CMS lists. */
export const SUGGESTIONS_LISTED = 10

export const suggestionListValidator = v.array(suggestionViewValidator)

/** The latest suggestions of one target, newest first. */
export async function readSuggestionsOfTarget(
  ctx: QueryCtx,
  target: SuggestionTarget,
) {
  const rows = await findSuggestionsOfDocument(
    ctx,
    toDocumentPathOfTarget(target),
  )
  return rows
    .filter((row) => isSameTarget(row.target, target))
    .sort((first, second) => second.createdAt - first.createdAt)
    .slice(0, SUGGESTIONS_LISTED)
    .map((row) => toSuggestionView(row))
}
