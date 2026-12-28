import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { aiStatusValidator, readAiStatus } from '../ai/overview'
import { readTitledLiveViolations } from '../content/liveviolations'
import { documentFindingValidator } from '../content/rules'
import { collectionValidator } from '../content/snapshot'
import { readGithubToken } from '../env'
import { readSourcesOverview } from '../metrics/overview'
import { findMetricByKey } from '../metrics/readings'
import { readPendingSummary } from './pending'
import {
  failureCauseValidator,
  readReleaseDocuments,
  releaseDocumentValidator,
  toFailureCause,
} from './releaselist'

/**
 * Panoramica (resolution 15): the last release, the drafts waiting, what
 * blocks them, live content that now fails a rule, source health and, the
 * assistant's pending proposals and spend. It reads what the
 * other screens read, so the overview never says anything they do not.
 */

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
  /** Scheduled releases that failed, while nothing went online after them. */
  failedSchedules: v.array(
    v.object({
      releaseId: v.id('releases'),
      /** When it was due. */
      at: v.number(),
      failure: failureCauseValidator,
      documents: v.array(releaseDocumentValidator),
    }),
  ),
  drafts: v.object({
    total: v.number(),
    newCount: v.number(),
    listed: v.array(
      v.object({
        collection: collectionValidator,
        key: v.string(),
        title: v.string(),
        isNew: v.boolean(),
        /** The first rule that stops it from being published, if any. */
        blockingRule: v.union(v.string(), v.null()),
      }),
    ),
  }),
  /** The rules on the drafts waiting to be published. */
  draftChecks: v.object({ blockCount: v.number(), warnCount: v.number() }),
  /** Live content that fails a rule now (ADR 0003). */
  liveViolations: v.array(
    v.object({
      ...documentFindingValidator.fields,
      title: v.string(),
      /** For a figure with no value: its source, by its label in Fonti. */
      sourceLabel: v.union(v.string(), v.null()),
    }),
  ),
  sources: v.object({
    total: v.number(),
    failingCount: v.number(),
    expiredCount: v.number(),
    awaitingCount: v.number(),
  }),
  /** The assistant: proposals waiting and what this month cost (ticket 14). */
  ai: aiStatusValidator,
})
export type Overview = Infer<typeof overviewValidator>

export async function readOverview(
  ctx: QueryCtx,
  now: number,
): Promise<Overview> {
  const pending = await readPendingSummary(ctx)
  const sources = await readSourcesOverview(
    ctx,
    readGithubToken() !== null,
    now,
  )
  const lastRelease = await readLastRelease(ctx)
  return {
    lastRelease,
    scheduled: await readScheduled(ctx),
    failedSchedules: await readFailedSchedules(
      ctx,
      lastRelease.kind === 'release' ? lastRelease.at : 0,
    ),
    drafts: {
      total: pending.total,
      newCount: pending.newCount,
      listed: pending.listed,
    },
    draftChecks: {
      blockCount: pending.blockCount,
      warnCount: pending.warnCount,
    },
    liveViolations: await readLiveViolationsWithSources(ctx),
    sources: {
      total: sources.metrics.length,
      failingCount: countStatus(sources.metrics, 'failing'),
      expiredCount: countStatus(sources.metrics, 'expired'),
      awaitingCount: countStatus(sources.metrics, 'awaiting-reading'),
    },
    ai: await readAiStatus(ctx, now),
  }
}

async function readLiveViolationsWithSources(ctx: QueryCtx) {
  const violations = await readTitledLiveViolations(ctx)
  return Promise.all(
    violations.map(async (violation) => {
      const metric =
        violation.metricKey === undefined
          ? null
          : await findMetricByKey(ctx, violation.metricKey)
      return { ...violation, sourceLabel: metric?.label ?? null }
    }),
  )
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
    .withIndex('by_status_and_published_at', (query) =>
      query.eq('status', 'published'),
    )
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

/** A failed release stays failed: the overview shows it until the site moves on. */
async function readFailedSchedules(
  ctx: QueryCtx,
  lastPublishedAt: number,
): Promise<Overview['failedSchedules']> {
  const releases = await ctx.db
    .query('releases')
    .withIndex('by_status', (query) => query.eq('status', 'failed'))
    .order('desc')
    .take(MAX_SCHEDULED_READ)
  return Promise.all(
    releases.flatMap((release) =>
      release.status === 'failed' && release.scheduledAt > lastPublishedAt
        ? [
            readReleaseDocuments(ctx, release.versionIds).then((documents) => ({
              releaseId: release._id,
              at: release.scheduledAt,
              failure: toFailureCause(release.failure),
              documents,
            })),
          ]
        : [],
    ),
  )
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
