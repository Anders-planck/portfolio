import { type Infer, v } from 'convex/values'

import type { Doc } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'
import { findDraftHead } from '../content/drafts'
import { findPublishedPointer } from '../content/pointers'
import type { DocumentRef } from '../content/snapshot'
import {
  failureCauseValidator,
  readReleaseDocuments,
  releaseDocumentValidator,
  toFailureCause,
} from './releaselist'

/** Failed releases one read looks at; far above what one owner schedules. */
const MAX_FAILED_READ = 50

export const failedScheduleValidator = v.object({
  releaseId: v.id('releases'),
  /** When it was due. */
  at: v.number(),
  failure: failureCauseValidator,
  documents: v.array(releaseDocumentValidator),
})
type FailedSchedule = Infer<typeof failedScheduleValidator>

/**
 * Scheduled releases that failed and still say something (P-D6). One the
 * checks or the Cestino stopped waits for its own documents: it stays until
 * each one that still exists has gone online after it was due. One a newer
 * publish overtook, or of files only, stays until anything goes online.
 */
export async function readFailedSchedules(
  ctx: QueryCtx,
  lastPublishedAt: number,
): Promise<FailedSchedule[]> {
  const releases = await ctx.db
    .query('releases')
    .withIndex('by_status', (query) => query.eq('status', 'failed'))
    .order('desc')
    .take(MAX_FAILED_READ)
  const schedules = await Promise.all(
    releases.flatMap((release) =>
      release.status === 'failed' ? [toFailedSchedule(ctx, release)] : [],
    ),
  )
  const shown = await Promise.all(
    schedules.map((schedule) => isStillFailing(ctx, schedule, lastPublishedAt)),
  )
  return schedules.filter((_, index) => shown[index])
}

async function toFailedSchedule(
  ctx: QueryCtx,
  release: Extract<Doc<'releases'>, { status: 'failed' }>,
): Promise<FailedSchedule> {
  return {
    releaseId: release._id,
    at: release.scheduledAt,
    failure: toFailureCause(release.failure),
    documents: await readReleaseDocuments(ctx, release.versionIds),
  }
}

async function isStillFailing(
  ctx: QueryCtx,
  { at, failure, documents }: FailedSchedule,
  lastPublishedAt: number,
) {
  const waitsForItsDocuments =
    (failure === 'rules' || failure === 'trash') && documents.length > 0
  if (!waitsForItsDocuments) {
    return at > lastPublishedAt
  }
  const waiting = await Promise.all(
    documents.map((document) => isWaitingOnline(ctx, document, at)),
  )
  return waiting.includes(true)
}

/** A document that still exists and has not gone online since `dueAt`. */
async function isWaitingOnline(
  ctx: QueryCtx,
  document: DocumentRef,
  dueAt: number,
) {
  if ((await findDraftHead(ctx, document)) === null) {
    return false
  }
  const pointer = await findPublishedPointer(ctx, document)
  const release = pointer === null ? null : await ctx.db.get(pointer.releaseId)
  return release?.status !== 'published' || release.publishedAt <= dueAt
}
