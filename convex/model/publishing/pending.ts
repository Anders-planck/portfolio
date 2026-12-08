import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { findDraftHead, readAllDraftSnapshots } from '../content/drafts'
import { readLiveSnapshots } from '../content/pointers'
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
import { fieldChangeValidator, toFieldChanges } from './diff'
import { toDocumentTitle } from './title'

/**
 * What Pubblica reviews: every draft that differs from what is live (or was
 * never published), with its changes field by field and locale by locale,
 * and the rules as publish would run them on all of them.
 */

export const pendingDocumentValidator = v.object({
  collection: collectionValidator,
  key: v.string(),
  title: v.string(),
  /** The draft revision the owner is reviewing; publish checks it (stale guard). */
  revision: v.number(),
  /** Never published: every written field is a change. */
  isNew: v.boolean(),
  changes: v.array(fieldChangeValidator),
})
export type PendingDocument = Infer<typeof pendingDocumentValidator>

export const pendingChangesValidator = v.object({
  documents: v.array(pendingDocumentValidator),
  /** The rules on all of these drafts; the CMS shows those of the selected ones. */
  findings: v.array(documentFindingValidator),
})
export type PendingChanges = Infer<typeof pendingChangesValidator>

export async function readPendingChanges(
  ctx: QueryCtx,
): Promise<PendingChanges> {
  const drafts = await readAllDraftSnapshots(ctx)
  const live = await readLiveSnapshots(ctx)
  const liveByPath = new Map(
    live.map((snapshot) => [toDocumentPath(snapshot), snapshot]),
  )
  const pending = drafts.flatMap((draft) => {
    const liveSnapshot = liveByPath.get(toDocumentPath(draft)) ?? null
    const changes = toFieldChanges(liveSnapshot, draft)
    return liveSnapshot !== null && changes.length === 0
      ? []
      : [{ draft, isNew: liveSnapshot === null, changes }]
  })
  const listed = await Promise.all(
    pending.map(({ draft, isNew, changes }) =>
      toPendingDocument(ctx, draft, { isNew, changes }),
    ),
  )
  const documents = listed.filter((document) => document !== null)
  const snapshots = pending.map(({ draft }) => draft)
  const findings = runPublishRules(
    snapshots,
    PUBLISH_RULES,
    await readRuleContext(ctx, snapshots),
  )
  return { documents, findings }
}

async function toPendingDocument(
  ctx: QueryCtx,
  draft: Snapshot,
  { isNew, changes }: Pick<PendingDocument, 'isNew' | 'changes'>,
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
    isNew,
    changes,
  }
}
