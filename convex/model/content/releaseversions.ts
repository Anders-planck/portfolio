import type { Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { toFieldChanges } from '../publishing/diff'
import { findPublishedPointer } from './pointers'
import type { Snapshot } from './snapshot'
import { toSnapshotFromStored } from './storedsnapshot'
import { writeVersion } from './versions'

/**
 * The versions a release carries, one per document: a new one, or the live
 * one again when the document shows the same as it (S-M6). Publishing an
 * unchanged draft keeps it online and adds no empty version to Cronologia;
 * "the same" is what Pubblica counts as no change.
 */
export function writeReleaseVersions(
  ctx: MutationCtx,
  snapshots: readonly Snapshot[],
  now: number,
): Promise<Id<'versions'>[]> {
  return Promise.all(
    snapshots.map(
      async (snapshot) =>
        (await findSameLiveVersion(ctx, snapshot)) ??
        writeVersion(ctx, snapshot, now),
    ),
  )
}

async function findSameLiveVersion(ctx: QueryCtx, snapshot: Snapshot) {
  const pointer = await findPublishedPointer(ctx, snapshot)
  const live = pointer === null ? null : await ctx.db.get(pointer.versionId)
  if (live === null) {
    return null
  }
  const changes = toFieldChanges(toSnapshotFromStored(live.snapshot), snapshot)
  return changes.length === 0 ? live._id : null
}
