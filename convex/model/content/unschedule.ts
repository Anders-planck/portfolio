import type { MutationCtx } from '../../_generated/server'
import { readScheduledReleases } from './scheduledreleases'
import { type DocumentRef, toDocumentPath } from './snapshot'
import { readVersions } from './versions'

/**
 * Takes a document out of every release waiting to go live; the other
 * documents keep their schedule, and a release left with nothing (no
 * document, no file to swap) is dropped (its job then finds nothing to
 * publish).
 */
export async function unscheduleDocument(
  ctx: MutationCtx,
  ref: DocumentRef,
): Promise<{ kind: 'cancelled' } | { kind: 'not-scheduled' }> {
  const path = toDocumentPath(ref)
  let hasCancelled = false
  for (const release of await readScheduledReleases(ctx)) {
    const versions = await readVersions(ctx, release.versionIds)
    const kept = versions.filter((version) => toDocumentPath(version) !== path)
    if (kept.length === versions.length) {
      continue
    }
    hasCancelled = true
    if (
      kept.length === 0 &&
      release.removedDocuments === undefined &&
      release.mediaFiles === undefined
    ) {
      // Without a file to swap it never named one (`releaseFiles`).
      await ctx.db.delete(release._id)
    } else {
      await ctx.db.patch(release._id, {
        versionIds: kept.map(({ _id }) => _id),
        expectedPointers: release.expectedPointers.filter(
          (pointer) => toDocumentPath(pointer) !== path,
        ),
      })
    }
  }
  return hasCancelled ? { kind: 'cancelled' } : { kind: 'not-scheduled' }
}
