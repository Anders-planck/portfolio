import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { readAllDraftSnapshots } from '../content/drafts'
import { localeValidator } from '../content/locales'
import { readLiveSnapshots } from '../content/pointers'
import { readScheduledReleases } from '../content/scheduledreleases'
import { collectionValidator, type Snapshot } from '../content/snapshot'
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { readVersions } from '../content/versions'
import { findMediaReferences } from './references'

/**
 * Which documents point at which media (story 41, "usage graph"). Read from
 * the documents themselves on every call, drafts and live versions, rather
 * than kept in a table: a portfolio has tens of documents, and a derived
 * copy could drift from what the site actually shows (LEN-05).
 */

export const mediaUsageValidator = v.object({
  collection: collectionValidator,
  key: v.string(),
  field: v.string(),
  /** The document's Italian title, when it has one of its own (a note). */
  title: v.union(v.string(), v.null()),
  /** The locale whose content uses it; null for a shared field (the CV). */
  locale: v.union(localeValidator, v.null()),
  /**
   * `live`: the published site shows it; `scheduled`: a release set for later
   * will; `draft`: the next publish would.
   */
  state: v.union(v.literal('draft'), v.literal('scheduled'), v.literal('live')),
  /** When the scheduled release goes out; only for `scheduled`. */
  scheduledAt: v.optional(v.number()),
})
export type MediaUsage = Infer<typeof mediaUsageValidator>

export async function readMediaUsages(
  ctx: QueryCtx,
): Promise<ReadonlyMap<string, MediaUsage[]>> {
  const [drafts, scheduled, live] = await Promise.all([
    readAllDraftSnapshots(ctx),
    readScheduledSnapshots(ctx),
    readLiveSnapshots(ctx),
  ])
  const references = [
    ...drafts.flatMap((snapshot) => toUsagesFromSnapshot(snapshot, 'draft')),
    ...scheduled.flatMap(({ snapshot, scheduledAt }) =>
      toUsagesFromSnapshot(snapshot, 'scheduled', scheduledAt),
    ),
    ...live.flatMap((snapshot) => toUsagesFromSnapshot(snapshot, 'live')),
  ]
  return references.reduce((usagesByMedia, { mediaId, usage }) => {
    usagesByMedia.set(mediaId, [...(usagesByMedia.get(mediaId) ?? []), usage])
    return usagesByMedia
  }, new Map<string, MediaUsage[]>())
}

async function readScheduledSnapshots(ctx: QueryCtx) {
  const releases = await readScheduledReleases(ctx)
  const scheduled = await Promise.all(
    releases.map(async ({ versionIds, scheduledAt }) =>
      (await readVersions(ctx, versionIds)).map((version) => ({
        snapshot: toSnapshotFromStored(version.snapshot),
        scheduledAt,
      })),
    ),
  )
  return scheduled.flat()
}

function toUsagesFromSnapshot(
  snapshot: Snapshot,
  state: MediaUsage['state'],
  scheduledAt?: number,
) {
  return findMediaReferences(snapshot).map(({ mediaId, field, locale }) => ({
    mediaId,
    usage: {
      collection: snapshot.collection,
      key: snapshot.key,
      field,
      title: toTitle(snapshot),
      locale,
      state,
      ...(scheduledAt === undefined ? {} : { scheduledAt }),
    },
  }))
}

function toTitle(snapshot: Snapshot) {
  if (snapshot.collection !== 'note') {
    return null
  }
  const italian = snapshot.content.find(({ locale }) => locale === 'it')
  const title = italian?.title.trim() ?? ''
  return title === '' ? null : title
}
