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
import { toMilestoneFields } from './milestone'
import { readPublishedSnapshot, readPublishedSnapshotsOf } from './pointers'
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
  /** The chapter keys of the page a scene of the publish goes with (same
   * key), as live after the publish; a page that is not there is absent. */
  pageChapterKeys: ReadonlyMap<string, ReadonlySet<string>>
  /** The face of every step as live after the publish (the selected steps
   * over the live ones), by key. */
  milestoneFaces: ReadonlyMap<string, number>
}

/** Faces of the steps as live after the publish: the selection wins over live. */
async function readMilestoneFaces(
  ctx: QueryCtx,
  snapshots: Snapshot[],
): Promise<RuleContext['milestoneFaces']> {
  const live = await readPublishedSnapshotsOf(ctx, 'milestone')
  const selected = snapshots.filter(
    ({ collection }) => collection === 'milestone',
  )
  const byKey = new Map(
    [...live, ...selected].flatMap((snapshot) =>
      snapshot.collection === 'milestone'
        ? [
            [
              snapshot.key,
              toMilestoneFields(snapshot.fields).faceNumber,
            ] as const,
          ]
        : [],
    ),
  )
  return byKey
}

/** Chapter keys by page key, for the pages the scenes of the publish go with. */
async function readPageChapterKeys(
  ctx: QueryCtx,
  snapshots: Snapshot[],
): Promise<RuleContext['pageChapterKeys']> {
  const pages = await Promise.all(
    snapshots
      .filter((snapshot) => snapshot.collection === 'scene')
      .map(async ({ key }) => {
        const selected = snapshots.find(
          (snapshot) => snapshot.collection === 'page' && snapshot.key === key,
        )
        return (
          selected ??
          (await readPublishedSnapshot(ctx, { collection: 'page', key }))
        )
      }),
  )
  return new Map(
    pages.flatMap((page) =>
      page?.collection === 'page'
        ? [
            [
              page.key,
              new Set(page.fields.chapters.map((chapter) => chapter.key)),
            ] as const,
          ]
        : [],
    ),
  )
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
    pageChapterKeys: await readPageChapterKeys(ctx, snapshots),
    milestoneFaces: await readMilestoneFaces(ctx, snapshots),
  }
}
