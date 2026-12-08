import { type Infer, v } from 'convex/values'

import type { Doc } from '../../_generated/dataModel'
import { aiModelValidator, aiModeValidator } from './modes'
import { suggestionStatusValidator } from './suggestionstate'
import { suggestionFailureValidator, suggestionTargetValidator } from './tables'

/** One suggestion as the CMS reads it: what it says, costs and where it stands. */
export const suggestionViewValidator = v.object({
  id: v.id('aiSuggestions'),
  target: suggestionTargetValidator,
  mode: aiModeValidator,
  status: suggestionStatusValidator,
  before: v.string(),
  after: v.string(),
  rationale: v.string(),
  model: aiModelValidator,
  estimatedCostUsd: v.number(),
  failure: v.optional(suggestionFailureValidator),
  rejectReason: v.optional(v.string()),
  createdAt: v.number(),
})
export type SuggestionView = Infer<typeof suggestionViewValidator>

export function toSuggestionView(row: Doc<'aiSuggestions'>): SuggestionView {
  return {
    id: row._id,
    target: row.target,
    mode: row.mode,
    status: row.status,
    before: row.before,
    after: row.after,
    rationale: row.rationale,
    model: row.model,
    estimatedCostUsd: row.estimatedCostUsd,
    ...(row.failure === undefined ? {} : { failure: row.failure }),
    ...(row.rejectReason === undefined
      ? {}
      : { rejectReason: row.rejectReason }),
    createdAt: row.createdAt,
  }
}
