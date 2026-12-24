import { type Infer, v } from 'convex/values'

import type { Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { recordActivity } from '../activity/log'
import { findDraftHead } from '../content/drafts'
import { collectionValidator, type Snapshot } from '../content/snapshot'
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { readNoteDrafts } from '../notes/drafts'
import { readNoteSlugClaims } from '../notes/slugclaims'
import { createProjectDraft } from '../projects/manage'
import { restoreDraftFromSnapshot } from '../publishing/restoredraft'
import { toDocumentTitle } from '../publishing/title'
import { TRASH_PAGE_SIZE } from './tables'

/** Trash entries as the CMS lists them, latest deletion first. */
export const trashEntryValidator = v.object({
  trashId: v.id('trash'),
  collection: collectionValidator,
  key: v.string(),
  title: v.string(),
  deletedAt: v.number(),
})
export type TrashEntry = Infer<typeof trashEntryValidator>

/** Why a restore brought nothing back, or that it did. */
export const trashRestoreOutcomeValidator = v.union(
  v.object({ kind: v.literal('restored') }),
  v.object({ kind: v.literal('not-found') }),
  /** A document with the same key exists again: rename or delete it first. */
  v.object({ kind: v.literal('key-taken') }),
  /** Another note holds the note's address since: change one of them first. */
  v.object({ kind: v.literal('slug-taken'), slug: v.string() }),
  v.object({ kind: v.literal('limit-reached') }),
)
export type TrashRestoreOutcome = Infer<typeof trashRestoreOutcomeValidator>

export async function readTrash(ctx: QueryCtx): Promise<TrashEntry[]> {
  const rows = await ctx.db
    .query('trash')
    .withIndex('by_deleted_at')
    .order('desc')
    .take(TRASH_PAGE_SIZE)
  return rows.map(({ _id, collection, key, snapshot, deletedAt }) => ({
    trashId: _id,
    collection,
    key,
    title: toDocumentTitle(toSnapshotFromStored(snapshot)),
    deletedAt,
  }))
}

/**
 * Brings a trashed draft back as a draft (not live). A repeated restore
 * finds nothing in the trash and says so (DATA-06).
 */
export async function restoreFromTrash(
  ctx: MutationCtx,
  trashId: Id<'trash'>,
  now: number,
): Promise<TrashRestoreOutcome> {
  const entry = await ctx.db.get(trashId)
  if (entry === null) {
    return { kind: 'not-found' }
  }
  const { collection, key } = entry
  if ((await findDraftHead(ctx, { collection, key })) !== null) {
    return { kind: 'key-taken' }
  }
  const snapshot = toSnapshotFromStored(entry.snapshot)
  if (snapshot.collection === 'note' && (await isSlugTaken(ctx, snapshot))) {
    return { kind: 'slug-taken', slug: snapshot.fields.slug }
  }
  if (collection === 'project') {
    const creation = await createProjectDraft(ctx, key, now)
    if (creation.kind === 'limit-reached') {
      return creation
    }
  }
  await restoreDraftFromSnapshot(ctx, snapshot, now)
  await ctx.db.delete(trashId)
  await recordActivity(
    ctx,
    { kind: 'restored-from-trash', collection, key },
    now,
  )
  return { kind: 'restored' }
}

/** Another note holds the slug, in a draft, live or scheduled. */
async function isSlugTaken(
  ctx: QueryCtx,
  { key, fields: { slug } }: Extract<Snapshot, { collection: 'note' }>,
) {
  if (slug === '') {
    return false
  }
  const claims = await readNoteSlugClaims(ctx, await readNoteDrafts(ctx))
  return claims.some((claim) => claim.key !== key && claim.slug === slug)
}

/** Deletes a trashed draft for good: the entry holds every language. */
export async function deleteFromTrash(
  ctx: MutationCtx,
  trashId: Id<'trash'>,
  now: number,
): Promise<{ kind: 'deleted' } | { kind: 'not-found' }> {
  const entry = await ctx.db.get(trashId)
  if (entry === null) {
    return { kind: 'not-found' }
  }
  await ctx.db.delete(trashId)
  await recordActivity(
    ctx,
    {
      kind: 'deleted-forever',
      collection: entry.collection,
      key: entry.key,
      title: toDocumentTitle(toSnapshotFromStored(entry.snapshot)),
    },
    now,
  )
  return { kind: 'deleted' }
}
