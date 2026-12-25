import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { toServedAppearanceFromStored } from '../appearanceproblems'
import { findDraftHead, readAllDraftSnapshots } from '../content/drafts'
import { readLiveSnapshots } from '../content/pointers'
import { isRemovable } from '../content/removal'
import { readRuleContext } from '../content/rulecontext'
import {
  documentFindingValidator,
  PUBLISH_RULES,
  runPublishRules,
} from '../content/rules'
import {
  collectionValidator,
  type Snapshot,
  toDocumentPath,
} from '../content/snapshot'
import { readLatestTrashEntry } from '../trash/latest'
import { type FieldChange, fieldChangeValidator, toFieldChanges } from './diff'
import {
  countPendingMedia,
  pendingMediaValidator,
  readPendingMedia,
} from './pendingmedia'
import { toDocumentTitle } from './title'

/**
 * What Pubblica reviews: every draft that differs from what is live (or was
 * never published, unless it is what the site already shows without a
 * release: the appearance's defaults), with its changes field by field and
 * locale by locale, and the rules as publish would run them on all of them.
 */

const pendingDocumentFields = {
  collection: collectionValidator,
  key: v.string(),
  title: v.string(),
  /**
   * The draft revision the owner is reviewing; publish checks it (stale
   * guard). A removal has no draft, so nothing to check: `-1`.
   */
  revision: v.number(),
  changes: v.array(fieldChangeValidator),
}

/**
 * `new`: never published, every written field is a change. `removal`:
 * deleted while live, publishing it takes it off the site.
 */
export const pendingDocumentValidator = v.union(
  v.object({
    ...pendingDocumentFields,
    change: v.union(v.literal('new'), v.literal('edited')),
  }),
  v.object({
    ...pendingDocumentFields,
    change: v.literal('removal'),
    /** When it went to the Cestino (deleted for good since: absent). */
    deletedAt: v.optional(v.number()),
    /** A note's: the address that stops answering. */
    slug: v.optional(v.string()),
  }),
)
export type PendingDocument = Infer<typeof pendingDocumentValidator>

export const pendingChangesValidator = v.object({
  documents: v.array(pendingDocumentValidator),
  /** The rules on all of these drafts; the CMS shows those of the selected ones. */
  findings: v.array(documentFindingValidator),
  /** Replaced files, each a change of its own. */
  media: v.array(pendingMediaValidator),
})
export type PendingChanges = Infer<typeof pendingChangesValidator>

interface PendingDraft {
  draft: Snapshot
  isNew: boolean
  changes: FieldChange[]
}

/**
 * What the site shows of a document never published: the appearance's
 * defaults (`appearance.getPublished`); any other document is not shown.
 */
function toServedWithoutRelease(draft: Snapshot): Snapshot | null {
  return draft.collection === 'appearance'
    ? { ...draft, fields: toServedAppearanceFromStored(null) }
    : null
}

/**
 * The drafts that differ from what the site shows, with how (never
 * published, or what changed).
 */
async function readPendingDrafts(
  ctx: QueryCtx,
  drafts: readonly Snapshot[],
): Promise<PendingDraft[]> {
  const live = await readLiveSnapshots(ctx)
  const liveByPath = new Map(
    live.map((snapshot) => [toDocumentPath(snapshot), snapshot]),
  )
  return drafts.flatMap((draft) => {
    const liveSnapshot = liveByPath.get(toDocumentPath(draft)) ?? null
    const served = liveSnapshot ?? toServedWithoutRelease(draft)
    return served !== null && toFieldChanges(served, draft).length === 0
      ? []
      : [
          {
            draft,
            isNew: liveSnapshot === null,
            changes: toFieldChanges(liveSnapshot, draft),
          },
        ]
  })
}

/**
 * Deleted documents still live. They have no draft, so their revision is
 * -1, which no draft has: one restored meanwhile makes the publish stale.
 */
async function readPendingRemovals(
  ctx: QueryCtx,
  drafts: readonly Snapshot[],
): Promise<PendingDocument[]> {
  const draftPaths = new Set(drafts.map(toDocumentPath))
  const removed = (await readLiveSnapshots(ctx)).filter(
    (live) =>
      isRemovable(live.collection) && !draftPaths.has(toDocumentPath(live)),
  )
  return Promise.all(
    removed.map(async (live) => {
      const entry = await readLatestTrashEntry(ctx, live)
      return {
        collection: live.collection,
        key: live.key,
        title: toDocumentTitle(live),
        revision: -1,
        change: 'removal' as const,
        changes: [],
        ...(entry === null ? {} : { deletedAt: entry.deletedAt }),
        ...(live.collection === 'note' ? { slug: live.fields.slug } : {}),
      }
    }),
  )
}

async function runRulesOn(ctx: QueryCtx, pending: readonly PendingDraft[]) {
  const snapshots = pending.map(({ draft }) => draft)
  return runPublishRules(
    snapshots,
    PUBLISH_RULES,
    await readRuleContext(ctx, snapshots),
  )
}

export async function readPendingChanges(
  ctx: QueryCtx,
): Promise<PendingChanges> {
  const drafts = await readAllDraftSnapshots(ctx)
  const pending = await readPendingDrafts(ctx, drafts)
  const listed = await Promise.all(
    pending.map(({ draft, isNew, changes }) =>
      toPendingDocument(ctx, draft, { isNew, changes }),
    ),
  )
  return {
    documents: [
      ...listed.filter((document) => document !== null),
      ...(await readPendingRemovals(ctx, drafts)),
    ],
    findings: await runRulesOn(ctx, pending),
    media: await readPendingMedia(ctx),
  }
}

/** Drafts Panoramica names; Pubblica lists all of them. */
const SUMMARY_LISTED = 8

/**
 * What Panoramica needs of the pending drafts: how many, how many are new,
 * the first few by name, whether a rule blocks each one, and what the rules
 * say. No field changes and no revisions travel to the client, so an autosave
 * does not resend a diff.
 */
export async function readPendingSummary(ctx: QueryCtx) {
  const pending = await readPendingDrafts(ctx, await readAllDraftSnapshots(ctx))
  const findings = await runRulesOn(ctx, pending)
  const blocks = findings.filter(({ severity }) => severity === 'block')
  return {
    total: pending.length,
    newCount: pending.filter(({ isNew }) => isNew).length,
    listed: pending.slice(0, SUMMARY_LISTED).map(({ draft, isNew }) => ({
      collection: draft.collection,
      key: draft.key,
      title: toDocumentTitle(draft),
      isNew,
      blockingRule:
        blocks.find(
          ({ collection, key }) =>
            collection === draft.collection && key === draft.key,
        )?.rule ?? null,
    })),
    blockCount: blocks.length,
    warnCount: findings.filter(({ severity }) => severity === 'warn').length,
  }
}

/** The numbers beside Progetti, Note and Pubblica in the CMS menu. */
export async function readMenuCounts(ctx: QueryCtx) {
  const drafts = await readAllDraftSnapshots(ctx)
  const pending = await readPendingDrafts(ctx, drafts)
  const countOf = (name: Snapshot['collection']) =>
    drafts.filter(({ collection }) => collection === name).length
  return {
    projectCount: countOf('project'),
    noteCount: countOf('note'),
    pendingCount:
      pending.length +
      (await readPendingRemovals(ctx, drafts)).length +
      (await countPendingMedia(ctx)),
  }
}

async function toPendingDocument(
  ctx: QueryCtx,
  draft: Snapshot,
  { isNew, changes }: Pick<PendingDraft, 'isNew' | 'changes'>,
): Promise<PendingDocument | null> {
  const head = await findDraftHead(ctx, draft)
  // A snapshot was just read from this draft, so its head exists; without
  // one there is no revision to publish at, and the document is left out.
  if (head === null) {
    return null
  }
  return {
    collection: draft.collection,
    key: draft.key,
    title: toDocumentTitle(draft),
    revision: head.revision,
    change: isNew ? 'new' : 'edited',
    changes,
  }
}
