import type { Doc } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'
import { readUnreviewedAiTexts } from '../ai/unreviewed'
import { readRuleMedia, type RuleMedia } from '../media/rulemedia'
import { readLatestReading } from '../metrics/readings'
import { MAX_METRICS } from '../metrics/tables'
import { readNoteDrafts } from '../notes/drafts'
import { type NoteSlugClaim, readNoteSlugClaims } from '../notes/slugclaims'
import type { ReservedTermMatcher } from '../reserved/matcher'
import { readReservedTermMatcher } from '../reserved/terms'
import type { RuleSettings } from '../rules/apply'
import { readRuleSettings } from '../rules/settings'
import type { Locale } from './locales'
import type { LocalizedSlug } from './localizedslug'
import { toMilestoneFields } from './milestone'
import { readPublishedSnapshot, readPublishedSnapshotsOf } from './pointers'
import { type Snapshot, toDocumentPath } from './snapshot'
import { toLocalizedSlugsOfSnapshot } from './snapshotslugs'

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
  /** The metrics that exist but have no verified reading yet: the site
   * would have no figure to show for them. */
  metricKeysWithoutValue: ReadonlySet<string>
  noteSlugClaims: readonly NoteSlugClaim[]
  /** The address every project and note has in each language (its own
   * copy's `seoSlug`), as live after the publish: the publish's documents
   * over the live ones. */
  slugClaims: readonly LocalizedSlug[]
  noteCount: number
  /** The key of every project live after the publish, hidden ones too: a
   * hidden project keeps its address for when it is shown again. */
  projectKeys: ReadonlySet<string>
  /** The key of every project that is live and shown, as after the publish
   * (the projects of the publish count), so a note never links a project
   * the site does not show. */
  shownProjectKeys: ReadonlySet<string>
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
  const faces = new Map<string, number>()
  for (const snapshot of [...live, ...selected]) {
    if (snapshot.collection === 'milestone') {
      faces.set(snapshot.key, toMilestoneFields(snapshot.fields).faceNumber)
    }
  }
  return faces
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

/** Whether each live project is shown, with the publish's own projects applied. */
async function readProjectVisibility(
  ctx: QueryCtx,
  snapshots: Snapshot[],
): Promise<ReadonlyMap<string, boolean>> {
  const shown = new Map(
    (await readPublishedSnapshotsOf(ctx, 'project')).flatMap((snapshot) =>
      snapshot.collection === 'project'
        ? [[snapshot.key, !snapshot.fields.isHidden] as const]
        : [],
    ),
  )
  for (const snapshot of snapshots) {
    if (snapshot.collection === 'project') {
      shown.set(snapshot.key, !snapshot.fields.isHidden)
    }
  }
  return shown
}

/** The per-language addresses of the site as it will be after the publish. */
async function readSlugClaims(
  ctx: QueryCtx,
  snapshots: Snapshot[],
): Promise<RuleContext['slugClaims']> {
  const [projects, notes] = await Promise.all([
    readPublishedSnapshotsOf(ctx, 'project'),
    readPublishedSnapshotsOf(ctx, 'note'),
  ])
  const selected = new Set(snapshots.map(toDocumentPath))
  return [
    ...[...projects, ...notes].filter(
      (snapshot) => !selected.has(toDocumentPath(snapshot)),
    ),
    ...snapshots,
  ].flatMap(toLocalizedSlugsOfSnapshot)
}

async function readMetricKeysWithoutValue(
  ctx: QueryCtx,
  metrics: readonly Doc<'metrics'>[],
): Promise<RuleContext['metricKeysWithoutValue']> {
  const readings = await Promise.all(
    metrics.map((metric) => readLatestReading(ctx, metric._id)),
  )
  return new Set(
    metrics.flatMap((metric, position) =>
      readings[position] === null ? [metric.key] : [],
    ),
  )
}

export async function readRuleContext(
  ctx: QueryCtx,
  snapshots: Snapshot[],
): Promise<RuleContext> {
  const metrics = await ctx.db.query('metrics').take(MAX_METRICS)
  const notes = await readNoteDrafts(ctx)
  const projects = await readProjectVisibility(ctx, snapshots)
  return {
    metricKeys: new Set(metrics.map((metric) => metric.key)),
    metricKeysWithoutValue: await readMetricKeysWithoutValue(ctx, metrics),
    noteSlugClaims: await readNoteSlugClaims(ctx, notes),
    slugClaims: await readSlugClaims(ctx, snapshots),
    noteCount: notes.length,
    projectKeys: new Set(projects.keys()),
    shownProjectKeys: new Set(
      [...projects].flatMap(([key, isShown]) => (isShown ? [key] : [])),
    ),
    media: await readRuleMedia(ctx, snapshots),
    reservedTerms: await readReservedTermMatcher(ctx),
    ruleSettings: await readRuleSettings(ctx),
    unreviewedAiFields: await readUnreviewedAiTexts(ctx, snapshots),
    pageChapterKeys: await readPageChapterKeys(ctx, snapshots),
    milestoneFaces: await readMilestoneFaces(ctx, snapshots),
  }
}
