import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { readDraftSnapshot } from '../content/drafts'
import { localeValidator } from '../content/locales'
import { readPublishedSnapshot } from '../content/pointers'
import {
  projectKindValidator,
  projectStageValidator,
  projectVisibilityValidator,
} from '../content/project'
import { MAX_PROJECTS } from '../content/projectdraft'
import { readRuleContext } from '../content/rulecontext'
import { PUBLISH_RULES, runPublishRules } from '../content/rules'
import type { SnapshotOf } from '../content/snapshot'
import { toStableJson } from './stablejson'

/** What the CMS reads of project drafts: the Progetti list. */

/** Where a project stands against the live site. */
export const projectPublicationValidator = v.union(
  v.literal('draft'),
  v.literal('published'),
  v.literal('changed'),
)
export type ProjectPublication = Infer<typeof projectPublicationValidator>

/** One row of the CMS Progetti list. */
export const projectRowValidator = v.object({
  key: v.string(),
  /** The Italian title, else the first translation's; '' when untitled. */
  title: v.string(),
  order: v.number(),
  kind: projectKindValidator,
  stage: projectStageValidator,
  visibility: projectVisibilityValidator,
  isHidden: v.boolean(),
  locales: v.array(localeValidator),
  publication: projectPublicationValidator,
  /** The draft revision publish checks. */
  revision: v.number(),
  /** The publish rules on the draft now, by severity. */
  blockCount: v.number(),
  warnCount: v.number(),
})
export type ProjectRow = Infer<typeof projectRowValidator>

function toTitleFromSnapshot(snapshot: SnapshotOf<'project'>) {
  const copy =
    snapshot.content.find((record) => record.locale === 'it') ??
    snapshot.content[0]
  return copy?.title ?? ''
}

async function readPublication(
  ctx: QueryCtx,
  snapshot: SnapshotOf<'project'>,
): Promise<ProjectPublication> {
  const live = await readPublishedSnapshot(ctx, {
    collection: 'project',
    key: snapshot.key,
  })
  if (live === null) {
    return 'draft'
  }
  return toStableJson(live) === toStableJson(snapshot) ? 'published' : 'changed'
}

/** Every project draft in project order, with where it stands and its checks. */
export async function listProjectRows(ctx: QueryCtx): Promise<ProjectRow[]> {
  const drafts = await ctx.db.query('projects').take(MAX_PROJECTS)
  const snapshots = (
    await Promise.all(
      drafts.map((draft) =>
        readDraftSnapshot(ctx, { collection: 'project', key: draft.key }),
      ),
    )
  ).filter((snapshot) => snapshot?.collection === 'project')
  const findings = runPublishRules(
    snapshots,
    PUBLISH_RULES,
    await readRuleContext(ctx, snapshots),
  )
  const rows = await Promise.all(
    snapshots.map(async (snapshot): Promise<ProjectRow> => {
      const own = findings.filter((finding) => finding.key === snapshot.key)
      return {
        key: snapshot.key,
        title: toTitleFromSnapshot(snapshot),
        order: snapshot.fields.order,
        kind: snapshot.fields.kind,
        stage: snapshot.fields.stage,
        visibility: snapshot.fields.visibility,
        isHidden: snapshot.fields.isHidden,
        locales: snapshot.content.map((record) => record.locale),
        publication: await readPublication(ctx, snapshot),
        revision:
          drafts.find((draft) => draft.key === snapshot.key)?.revision ?? 0,
        blockCount: own.filter((finding) => finding.severity === 'block')
          .length,
        warnCount: own.filter((finding) => finding.severity === 'warn').length,
      }
    }),
  )
  return rows.sort((first, second) => first.order - second.order)
}

/**
 * The publish rules on one project draft now, the same code publish runs
 * (what the editor's "Controlli" list shows); empty for an unknown project.
 */
export async function readProjectFindings(ctx: QueryCtx, key: string) {
  const snapshot = await readDraftSnapshot(ctx, { collection: 'project', key })
  if (snapshot === null) {
    return []
  }
  return runPublishRules(
    [snapshot],
    PUBLISH_RULES,
    await readRuleContext(ctx, [snapshot]),
  )
}
