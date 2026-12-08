import { defineTable } from 'convex/server'
import { type Infer, v } from 'convex/values'

import { localeValidator } from '../content/locales'
import { collectionValidator } from '../content/snapshot'
import { translationMarkValidator } from '../translations/status'
import { aiModelValidator, aiModeValidator } from './modes'
import { proposalRefusalReasonValidator } from './proposalcheck'
import { suggestionStatusValidator } from './suggestionstate'

/**
 * The AI assistant's table (README), spread into `convex/schema.ts`. One row
 * is one run of the assistant (ADR 0006): what it was asked, what it wrote
 * while it ran (so the CMS follows it live and a reload keeps it), what it
 * cost, and what the owner decided.
 */

/** The most suggestions one read lists (a month's runs, a document's runs). */
export const MAX_SUGGESTION_ROWS = 2000

/** Where a proposal goes: one text of a draft, or the alt text of an image. */
export const suggestionTargetValidator = v.union(
  v.object({
    kind: v.literal('field'),
    collection: collectionValidator,
    key: v.string(),
    /** The field path of `model/translations/fields.ts` (`title`, `stats.0.label`). */
    field: v.string(),
    locale: localeValidator,
  }),
  v.object({
    kind: v.literal('media-alt'),
    mediaId: v.id('media'),
    locale: localeValidator,
  }),
)
export type SuggestionTarget = Infer<typeof suggestionTargetValidator>

/** Why a run did not produce a proposal the owner can use. */
export const suggestionFailureValidator = v.union(
  v.object({
    kind: v.literal('provider'),
    reason: v.union(
      v.literal('timeout'),
      v.literal('rate-limit'),
      v.literal('refusal'),
      v.literal('unavailable'),
      /** The model ran out of room before it finished its answer. */
      v.literal('cut-off'),
    ),
  }),
  /** The model answered, but its text broke a publish rule: never stored. */
  v.object({
    kind: v.literal('output-refused'),
    reason: proposalRefusalReasonValidator,
  }),
)
export type SuggestionFailure = Infer<typeof suggestionFailureValidator>

/**
 * What the assistant has used, in one row (README): the month's spend, what
 * running requests have set aside, the month's request count, and the
 * proposals waiting. The budget check and the status read only this.
 */
export const AI_LEDGER_TABLE = defineTable({
  /** The first instant (UTC) of the month the spend and the count belong to. */
  monthStartMs: v.number(),
  spentUsd: v.number(),
  reservedUsd: v.number(),
  requestCount: v.number(),
  pendingCount: v.number(),
})

export const AI_TABLES = {
  aiLedger: AI_LEDGER_TABLE,
  aiSuggestions: defineTable({
    target: suggestionTargetValidator,
    /** `collection/key` or `media/<id>`: finds every suggestion of a document. */
    documentPath: v.string(),
    mode: aiModeValidator,
    status: suggestionStatusValidator,
    /** The text the proposal replaces, as it was when the run started. */
    before: v.string(),
    /**
     * The text the assistant works from: `before` to rewrite it, the Italian
     * to translate it, nothing for an image. Fixed at the start, so the
     * "da rivedere" mark of a translation names the Italian it followed.
     */
    source: v.string(),
    /** What the assistant wrote; grows while the run is `running`. */
    after: v.string(),
    rationale: v.string(),
    model: aiModelValidator,
    inputTokens: v.number(),
    outputTokens: v.number(),
    /** What the run cost, once it has ended; the worst case is `reservedCostUsd` until then. */
    estimatedCostUsd: v.number(),
    /**
     * Which try of the row this is: a retry makes a new one, and what an
     * older try reports is ignored, so one run writes at a time.
     */
    attempt: v.number(),
    /** The worst case set aside from the budget while the run is going; 0 once it has ended. */
    reservedCostUsd: v.number(),
    /**
     * The translation mark this proposal replaced when it was accepted
     * (null: there was none), put back by an undo. Absent: nothing to put back.
     */
    previousMark: v.optional(v.union(v.null(), translationMarkValidator)),
    failure: v.optional(suggestionFailureValidator),
    rejectReason: v.optional(v.string()),
    decidedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_document_path', ['documentPath'])
    .index('by_status', ['status'])
    .index('by_created_at', ['createdAt']),
}
