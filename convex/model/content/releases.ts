import { type Infer, v } from 'convex/values'

import { internal } from '../../_generated/api'
import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { recordActivity } from '../activity/log'
import {
  applyMediaChanges,
  dropStoredFiles,
  findStaleMedia,
  forgetReleaseFiles,
  mediaFileChangeValidator,
  readMediaChanges,
  recordReleaseFiles,
  type ReviewedMedia,
} from '../media/filechanges'
import { recordNoteFirstPublications } from '../notes/firstpublication'
import { readDraftRevision } from './drafts'
import { checkPublishLimits } from './limits'
import {
  expectedPointerValidator,
  findMovedPointers,
  movePublishedPointers,
  readCurrentPointers,
  readLiveVersionIdsAfter,
  unpublishDocuments,
} from './pointers'
import { readSelection } from './removal'
import { findRepeatedRequest, requestKindValidator } from './requests'
import { readRuleContext } from './rulecontext'
import {
  type DocumentFinding,
  documentFindingValidator,
  hasBlockingFinding,
  PUBLISH_RULES,
  runPublishRules,
} from './rules'
import {
  type DocumentRef,
  documentRefValidator,
  type ReviewedDraft,
} from './snapshot'
import { toSnapshotFromStored } from './storedsnapshot'
import { readVersions, writeVersions } from './versions'

/**
 * Releases (ADR 0003): publish freezes the selected drafts into immutable
 * versions, groups them in a release and moves the published pointers, all
 * in one mutation. Blocked, stale and failed publishes are results the owner
 * sees (DATA-03).
 */
const RELEASE_BASE_FIELDS = {
  versionIds: v.array(v.id('versions')),
  note: v.string(),
  requestId: v.string(),
  requestKind: requestKindValidator,
  /** Rule findings at publish: warnings, or the blocks that failed it. */
  findings: v.array(documentFindingValidator),
  /** Deleted documents this release takes off the site. */
  removedDocuments: v.optional(v.array(documentRefValidator)),
  /** Media whose file this release swapped, with the file each had before. */
  mediaFiles: v.optional(v.array(mediaFileChangeValidator)),
}

/** Why a scheduled release did not go live when it came due. */
export const releaseFailureValidator = v.union(
  v.object({ kind: v.literal('rules') }),
  /** These documents, or these media's files, changed after it was scheduled. */
  v.object({
    kind: v.literal('conflict'),
    documents: v.array(documentRefValidator),
    mediaIds: v.optional(v.array(v.id('media'))),
  }),
)

export const releaseValidator = v.union(
  v.object({
    ...RELEASE_BASE_FIELDS,
    status: v.literal('scheduled'),
    scheduledAt: v.number(),
    /** Each document's pointer when it was scheduled, to detect newer content. */
    expectedPointers: v.array(expectedPointerValidator),
  }),
  v.object({
    ...RELEASE_BASE_FIELDS,
    status: v.literal('published'),
    publishedAt: v.number(),
    scheduledAt: v.optional(v.number()),
    /** Every live version right after this release: what a rollback restores. */
    liveVersionIds: v.array(v.id('versions')),
    /** Set on a rollback: the release whose site it restored. */
    rolledBackFrom: v.optional(v.id('releases')),
  }),
  v.object({
    ...RELEASE_BASE_FIELDS,
    status: v.literal('failed'),
    scheduledAt: v.number(),
    failedAt: v.number(),
    failure: releaseFailureValidator,
  }),
)

export const publishOutcomeValidator = v.union(
  /** The time asked for is not in the future: nothing is written. */
  v.object({ status: v.literal('past') }),
  v.object({
    status: v.literal('blocked'),
    findings: v.array(documentFindingValidator),
  }),
  /** A draft changed after the owner reviewed it: review again, then publish. */
  v.object({
    status: v.literal('stale'),
    documents: v.array(documentRefValidator),
  }),
  v.object({
    status: v.union(v.literal('published'), v.literal('scheduled')),
    releaseId: v.id('releases'),
    findings: v.array(documentFindingValidator),
  }),
  v.object({
    status: v.literal('failed'),
    releaseId: v.id('releases'),
    findings: v.array(documentFindingValidator),
    failure: releaseFailureValidator,
  }),
)
type PublishOutcome = Infer<typeof publishOutcomeValidator>
export type ReleaseFailure = Infer<typeof releaseFailureValidator>

interface PublishRequest {
  selection: ReviewedDraft[]
  /** Replaced files chosen with the documents, or alone. */
  media?: ReviewedMedia[]
  note: string
  requestId: string
  /** Epoch ms, in the future: schedule the release. Omitted: publish now. */
  scheduledAt?: number
}

export async function publishSelection(
  ctx: MutationCtx,
  request: PublishRequest,
  now: number,
): Promise<PublishOutcome> {
  const { selection, note, requestId, scheduledAt, media = [] } = request
  const repeated = await findRepeatedRequest(ctx, {
    requestId,
    kind: 'publish',
  })
  if (repeated !== null) {
    return toPublishOutcomeFromRelease(repeated)
  }
  // Asking to schedule never publishes at once.
  if (scheduledAt !== undefined && scheduledAt <= now) {
    return { status: 'past' }
  }
  checkPublishLimits({
    selection,
    note,
    mediaIds: media.map(({ mediaId }) => mediaId),
  })
  const staleDocuments = await findStaleDrafts(ctx, selection)
  const mediaChanges = await readMediaChanges(ctx, media)
  if (staleDocuments.length > 0 || mediaChanges === null) {
    // A media has no document to name: the CMS says "review again" all the same.
    return { status: 'stale', documents: staleDocuments }
  }
  const { snapshots, removed } = await readSelection(ctx, selection)
  const findings = runPublishRules(
    snapshots,
    PUBLISH_RULES,
    await readRuleContext(ctx, snapshots),
  )
  if (hasBlockingFinding(findings)) {
    return { status: 'blocked', findings }
  }
  const versionIds = await writeVersions(ctx, snapshots, now)
  const releaseFields = {
    versionIds,
    ...(removed.length === 0 ? {} : { removedDocuments: removed }),
    ...(mediaChanges.length === 0 ? {} : { mediaFiles: mediaChanges }),
    note,
    requestId,
    requestKind: 'publish' as const,
    findings,
  }
  if (scheduledAt !== undefined) {
    // Versions are frozen now; edits made after scheduling wait for the next
    // publish. Rules and newer content are checked again when it comes due.
    const releaseId = await ctx.db.insert('releases', {
      ...releaseFields,
      status: 'scheduled',
      scheduledAt,
      expectedPointers: await readCurrentPointers(ctx, selection),
    })
    await recordReleaseFiles(ctx, releaseId, mediaChanges)
    await ctx.scheduler.runAt(scheduledAt, internal.content.publishScheduled, {
      releaseId,
    })
    await recordActivity(
      ctx,
      { kind: 'scheduled', releaseId, scheduledAt },
      now,
    )
    return { status: 'scheduled', releaseId, findings }
  }
  const versions = await readVersions(ctx, versionIds)
  const releaseId = await ctx.db.insert('releases', {
    ...releaseFields,
    status: 'published',
    publishedAt: now,
    liveVersionIds: await readLiveVersionIdsAfter(ctx, versions, removed),
  })
  await movePublishedPointers(ctx, releaseId, versions)
  await unpublishDocuments(ctx, removed)
  await applyMediaChanges(ctx, mediaChanges)
  await recordReleaseFiles(ctx, releaseId, mediaChanges)
  await recordNoteFirstPublications(ctx, versions, now)
  await recordActivity(
    ctx,
    {
      kind: 'published',
      releaseId,
      documentCount: versions.length + removed.length + mediaChanges.length,
    },
    now,
  )
  return { status: 'published', releaseId, findings }
}

/**
 * Makes a due scheduled release live, unless a document was published or
 * rolled back since it was scheduled, or a file it swaps was swapped or
 * deleted since (newer content wins), or a rule now blocks it. Either way it
 * applies all of its documents or none.
 */
export async function publishScheduledRelease(
  ctx: MutationCtx,
  releaseId: Id<'releases'>,
  now: number,
) {
  const release = await ctx.db.get(releaseId)
  if (release?.status !== 'scheduled') {
    return
  }
  const { versionIds, note, requestId, requestKind, scheduledAt } = release
  const removed = release.removedDocuments ?? []
  const versions = await readVersions(ctx, versionIds)
  const snapshots = versions.map(({ snapshot }) =>
    toSnapshotFromStored(snapshot),
  )
  const findings = runPublishRules(
    snapshots,
    PUBLISH_RULES,
    await readRuleContext(ctx, snapshots),
  )
  const releaseFields = {
    versionIds,
    ...(removed.length === 0 ? {} : { removedDocuments: removed }),
    note,
    requestId,
    requestKind,
    findings,
  }
  const mediaFiles = release.mediaFiles ?? []
  const failure = toReleaseFailure({
    conflicts: await findMovedPointers(ctx, release.expectedPointers),
    staleMedia: await findStaleMedia(ctx, mediaFiles),
    findings,
  })
  if (failure !== null) {
    await ctx.db.replace(releaseId, {
      ...releaseFields,
      status: 'failed',
      scheduledAt,
      failedAt: now,
      failure,
    })
    // It swapped no file: one it alone kept in R2 goes.
    await dropStoredFiles(ctx, await forgetReleaseFiles(ctx, releaseId))
    await recordActivity(
      ctx,
      { kind: 'schedule-failed', releaseId, reason: failure.kind },
      now,
    )
    return
  }
  // It swaps every file it named when scheduled: its `releaseFiles` stay.
  await applyMediaChanges(ctx, mediaFiles)
  await ctx.db.replace(releaseId, {
    ...releaseFields,
    ...(mediaFiles.length === 0 ? {} : { mediaFiles }),
    status: 'published',
    scheduledAt,
    publishedAt: now,
    liveVersionIds: await readLiveVersionIdsAfter(ctx, versions, removed),
  })
  await movePublishedPointers(ctx, releaseId, versions)
  await unpublishDocuments(ctx, removed)
  await recordNoteFirstPublications(ctx, versions, now)
  await recordActivity(ctx, { kind: 'schedule-applied', releaseId }, now)
}

function toPublishOutcomeFromRelease(release: Doc<'releases'>): PublishOutcome {
  const { _id: releaseId, findings } = release
  if (release.status === 'failed') {
    return { status: 'failed', releaseId, findings, failure: release.failure }
  }
  return { status: release.status, releaseId, findings }
}

/**
 * Newer content wins over rules: a conflict is reported first. A file
 * swapped or deleted since is newer content too.
 */
function toReleaseFailure({
  conflicts,
  staleMedia,
  findings,
}: {
  conflicts: DocumentRef[]
  staleMedia: Id<'media'>[]
  findings: DocumentFinding[]
}): ReleaseFailure | null {
  if (conflicts.length > 0 || staleMedia.length > 0) {
    const files = staleMedia.length === 0 ? {} : { mediaIds: staleMedia }
    return { kind: 'conflict', documents: conflicts, ...files }
  }
  return hasBlockingFinding(findings) ? { kind: 'rules' } : null
}

async function findStaleDrafts(
  ctx: QueryCtx,
  selection: ReviewedDraft[],
): Promise<DocumentRef[]> {
  const revisions = await Promise.all(
    selection.map((draft) => readDraftRevision(ctx, draft)),
  )
  return selection
    .filter((draft, index) => {
      const revision = revisions[index]
      // A missing draft is not stale: readSelection handles it.
      return revision !== null && revision !== draft.revision
    })
    .map(({ collection, key }) => ({ collection, key }))
}
