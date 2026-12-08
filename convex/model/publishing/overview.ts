import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { readLiveViolations } from '../content/liveviolations'
import { documentFindingValidator } from '../content/rules'
import { collectionValidator } from '../content/snapshot'
import { readGithubToken } from '../env'
import { readSourcesOverview } from '../metrics/overview'
import { readPendingChanges } from './pending'

/**
 * Panoramica (resolution 15): the last release, the drafts waiting, what
 * blocks them, live content that now fails a rule, source health and, once
 * the assistant exists, its pending proposals and spend. It reads what the
 * other screens read, so the overview never says anything they do not.
 */

/** Drafts Panoramica names; Pubblica lists all of them. */
const DRAFTS_LISTED = 8
/** Scheduled releases one read counts; far above what one owner schedules. */
const MAX_SCHEDULED_READ = 50

export const overviewValidator = v.object({
  lastRelease: v.union(
    v.object({ kind: v.literal('none') }),
    v.object({
      kind: v.literal('release'),
      releaseId: v.id('releases'),
      at: v.number(),
      note: v.string(),
      isRollback: v.boolean(),
    }),
  ),
  scheduled: v.object({
    count: v.number(),
    nextAt: v.union(v.number(), v.null()),
  }),
  drafts: v.object({
    total: v.number(),
    newCount: v.number(),
    listed: v.array(
      v.object({
        collection: collectionValidator,
        key: v.string(),
        title: v.string(),
        isNew: v.boolean(),
      }),
    ),
  }),
  /** The rules on the drafts waiting to be published. */
  draftChecks: v.object({ blockCount: v.number(), warnCount: v.number() }),
  /** Live content that fails a rule now (ADR 0003). */
  liveViolations: v.array(documentFindingValidator),
  sources: v.object({
    total: v.number(),
    failingCount: v.number(),
    expiredCount: v.number(),
    awaitingCount: v.number(),
  }),
  /**
   * The assistant (ticket 14, #23) is not built yet: pending proposals and
   * spend have no source. Ticket 14 gives this its `ready` member.
   */
  ai: v.object({ kind: v.literal('not-started') }),
})
export type Overview = Infer<typeof overviewValidator>

export async function readOverview(
  ctx: QueryCtx,
  now: number,
): Promise<Overview> {
  const pending = await readPendingChanges(ctx)
  const sources = await readSourcesOverview(
    ctx,
    readGithubToken() !== null,
    now,
  )
  return {
    lastRelease: await readLastRelease(ctx),
    scheduled: await readScheduled(ctx),
    drafts: {
      total: pending.documents.length,
      newCount: pending.documents.filter(({ isNew }) => isNew).length,
      listed: pending.documents
        .slice(0, DRAFTS_LISTED)
        .map(({ collection, key, title, isNew }) => ({
          collection,
          key,
          title,
          isNew,
        })),
    },
    draftChecks: {
      blockCount: countSeverity(pending.findings, 'block'),
      warnCount: countSeverity(pending.findings, 'warn'),
    },
    liveViolations: await readLiveViolations(ctx),
    sources: {
      total: sources.metrics.length,
      failingCount: countStatus(sources.metrics, 'failing'),
      expiredCount: countStatus(sources.metrics, 'expired'),
      awaitingCount: countStatus(sources.metrics, 'awaiting-reading'),
    },
    ai: { kind: 'not-started' },
  }
}

function countSeverity(
  findings: readonly { severity: 'block' | 'warn' }[],
  severity: 'block' | 'warn',
) {
  return findings.filter((finding) => finding.severity === severity).length
}

function countStatus(
  metrics: readonly { status: { kind: string } }[],
  kind: string,
) {
  return metrics.filter(({ status }) => status.kind === kind).length
}

async function readLastRelease(
  ctx: QueryCtx,
): Promise<Overview['lastRelease']> {
  const release = await ctx.db
    .query('releases')
    .withIndex('by_status', (query) => query.eq('status', 'published'))
    .order('desc')
    .first()
  if (release?.status !== 'published') {
    return { kind: 'none' }
  }
  return {
    kind: 'release',
    releaseId: release._id,
    at: release.publishedAt,
    note: release.note,
    isRollback: release.rolledBackFrom !== undefined,
  }
}

async function readScheduled(ctx: QueryCtx): Promise<Overview['scheduled']> {
  const releases = await ctx.db
    .query('releases')
    .withIndex('by_status', (query) => query.eq('status', 'scheduled'))
    .take(MAX_SCHEDULED_READ)
  const times = releases.flatMap((release) =>
    release.status === 'scheduled' ? [release.scheduledAt] : [],
  )
  return {
    count: times.length,
    nextAt: times.length === 0 ? null : Math.min(...times),
  }
}
