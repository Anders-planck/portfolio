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

const usagePlace = {
  collection: collectionValidator,
  key: v.string(),
  field: v.string(),
  /** The document's Italian title, when it has one of its own (a note). */
  title: v.union(v.string(), v.null()),
  /** The locale whose content uses it; null for a shared field (the CV). */
  locale: v.union(localeValidator, v.null()),
}

/**
 * `live`: the published site shows it; `draft`: the next publish would;
 * `scheduled`: a release set for `scheduledAt` will.
 */
export const mediaUsageValidator = v.union(
  v.object({
    ...usagePlace,
    state: v.union(v.literal('draft'), v.literal('live')),
  }),
  v.object({
    ...usagePlace,
    state: v.literal('scheduled'),
    scheduledAt: v.number(),
  }),
)
export type MediaUsage = Infer<typeof mediaUsageValidator>
type UsageState =
  { state: 'draft' | 'live' } | { state: 'scheduled'; scheduledAt: number }

export async function readMediaUsages(
  ctx: QueryCtx,
): Promise<ReadonlyMap<string, MediaUsage[]>> {
  const [drafts, scheduled, live] = await Promise.all([
    readAllDraftSnapshots(ctx),
    readScheduledSnapshots(ctx),
    readLiveSnapshots(ctx),
  ])
  const references = [
    ...drafts.flatMap((snapshot) =>
      toUsagesFromSnapshot(snapshot, { state: 'draft' }),
    ),
    ...scheduled.flatMap(({ snapshot, scheduledAt }) =>
      toUsagesFromSnapshot(snapshot, { state: 'scheduled', scheduledAt }),
    ),
    ...live.flatMap((snapshot) =>
      toUsagesFromSnapshot(snapshot, { state: 'live' }),
    ),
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
  when: UsageState,
): { mediaId: string; usage: MediaUsage }[] {
  return findMediaReferences(snapshot).map(({ mediaId, field, locale }) => ({
    mediaId,
    usage: {
      collection: snapshot.collection,
      key: snapshot.key,
      field,
      title: toTitle(snapshot),
      locale,
      ...when,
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
