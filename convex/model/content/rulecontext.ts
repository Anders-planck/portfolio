import type { QueryCtx } from '../../_generated/server'
import { readRuleMedia, type RuleMedia } from '../media/rulemedia'
import { MAX_METRICS } from '../metrics/tables'
import { readNoteDrafts } from '../notes/drafts'
import { type NoteSlugClaim, readNoteSlugClaims } from '../notes/slugclaims'
import type { ReservedTermMatcher } from '../reserved/matcher'
import { readReservedTermMatcher } from '../reserved/terms'
import type { RuleSettings } from '../rules/apply'
import { readRuleSettings } from '../rules/settings'
import type { Locale } from './locales'
import type { Snapshot } from './snapshot'

/** A field of a document holding AI-written text the owner has not reviewed. */
export interface UnreviewedAiField {
  collection: Snapshot['collection']
  key: string
  field: string
  locale: Locale | null
}

/**
 * What the publish rules know beyond the document: the metric keys that
 * exist, so a reference to a missing metric blocks (ADR 0004); every slug a
 * note holds (draft, live or scheduled), so two notes never share an
 * address; how many note drafts exist, so the read cap is never passed;
 * the media the documents point at, with their alt text; the reserved-term
 * matcher (ADR 0009); the owner's choices in Regole; and AI-written fields
 * nobody reviewed.
 */
export interface RuleContext {
  metricKeys: ReadonlySet<string>
  noteSlugClaims: readonly NoteSlugClaim[]
  noteCount: number
  /** Media the documents of the publish point at, by the id as written; a
   * missing or malformed id is absent. */
  media: ReadonlyMap<string, RuleMedia>
  reservedTerms: ReservedTermMatcher
  ruleSettings: RuleSettings
  unreviewedAiFields: readonly UnreviewedAiField[]
}

export async function readRuleContext(
  ctx: QueryCtx,
  snapshots: Snapshot[],
): Promise<RuleContext> {
  const metrics = await ctx.db.query('metrics').take(MAX_METRICS)
  const notes = await readNoteDrafts(ctx)
  return {
    metricKeys: new Set(metrics.map((metric) => metric.key)),
    noteSlugClaims: await readNoteSlugClaims(ctx, notes),
    noteCount: notes.length,
    media: await readRuleMedia(ctx, snapshots),
    reservedTerms: await readReservedTermMatcher(ctx),
    ruleSettings: await readRuleSettings(ctx),
    // TODO(#23): the AI assistant's suggestions that are ready but not yet
    // accepted or rejected, once its `aiSuggestions` table exists.
    unreviewedAiFields: [],
  }
}
