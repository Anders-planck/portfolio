import type { QueryCtx } from '../../_generated/server'
import { readPublishedSnapshotsOf } from '../content/pointers'
import type { ProjectAiShare } from '../content/project'
import { toProseFieldsFromSnapshot } from '../content/prose'
import type { SnapshotOf } from '../content/snapshot'
import type { HomeRendering } from '../home/sources'
import { readLargeNumberStyle } from '../metrics/readings'
import { listReferencedMetricKeys } from '../metrics/references'
import { readRenderableMetrics } from '../metrics/renderable'
import { toAiShare } from './aishare'
import { toProjectCards, toProjectPage } from './compose'
import type { AiShare, ProjectCard, ProjectPage } from './view'

/** The live version of every published project (hidden ones included). */
export async function readPublishedProjects(
  ctx: QueryCtx,
): Promise<SnapshotOf<'project'>[]> {
  const snapshots = await readPublishedSnapshotsOf(ctx, 'project')
  return snapshots.filter((snapshot) => snapshot.collection === 'project')
}

/**
 * The rendering of the published projects in the asked locales: every metric
 * their prose references, or their AI share counts, is read once (ADR 0004).
 */
export async function readProjectRendering(
  ctx: QueryCtx,
  projects: readonly SnapshotOf<'project'>[],
  locales: HomeRendering['locales'],
): Promise<HomeRendering> {
  const metricKeys = [
    ...projects
      .flatMap(toProseFieldsFromSnapshot)
      .flatMap(({ text }) => listReferencedMetricKeys(text)),
    ...projects.flatMap(({ fields: { aiShare } }) => [
      aiShare.countMetricKey,
      aiShare.totalMetricKey,
    ]),
  ]
  const [metrics, largeNumberStyle] = await Promise.all([
    readRenderableMetrics(ctx, metricKeys),
    readLargeNumberStyle(ctx),
  ])
  return { locales, metrics, largeNumberStyle }
}

/** The Lavori slabs from the published projects. */
export async function readProjectCards(
  ctx: QueryCtx,
  locales: HomeRendering['locales'],
): Promise<ProjectCard[]> {
  const projects = await readPublishedProjects(ctx)
  return toProjectCards(
    projects,
    await readProjectRendering(ctx, projects, locales),
  )
}

/** One project's page from the published projects. */
export async function readProjectPage(
  ctx: QueryCtx,
  key: string,
  locales: HomeRendering['locales'],
): Promise<ProjectPage> {
  const projects = await readPublishedProjects(ctx)
  return toProjectPage(
    projects,
    key,
    await readProjectRendering(ctx, projects, locales),
  )
}

/**
 * The share of work made with an agent as the Italian page will write it, for
 * the editor's preview: the page's own rule, on the metrics being picked.
 */
export async function readAiSharePreview(
  ctx: QueryCtx,
  { countMetricKey, totalMetricKey }: ProjectAiShare,
): Promise<Omit<AiShare, 'label'> | null> {
  const [metrics, largeNumberStyle] = await Promise.all([
    readRenderableMetrics(ctx, [countMetricKey, totalMetricKey]),
    readLargeNumberStyle(ctx),
  ])
  const share = toAiShare({ countMetricKey, totalMetricKey }, [], {
    locales: ['it'],
    metrics,
    largeNumberStyle,
  })
  return share && { count: share.count, total: share.total, ratio: share.ratio }
}
