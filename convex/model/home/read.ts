import type { QueryCtx } from '../../_generated/server'
import {
  readPublishedSnapshot,
  readPublishedSnapshotsOf,
} from '../content/pointers'
import { toProseFieldsFromSnapshot } from '../content/prose'
import {
  type Snapshot,
  type SnapshotOf,
  toDocumentPath,
} from '../content/snapshot'
import { readPublishedCv } from '../media/cv'
import { readLargeNumberStyle } from '../metrics/readings'
import { listReferencedMetricKeys } from '../metrics/references'
import { readRenderableMetrics } from '../metrics/renderable'
import { composeHomeView } from './compose'
import type { HomeRendering, HomeSources } from './sources'
import type { HomeView } from './view'

/** The documents Home is made of besides the projects and milestones. */
export const HOME_PAGE = { collection: 'page', key: 'home' } as const
export const HOME_SCENE = { collection: 'scene', key: 'home' } as const
const PROFILE = { collection: 'profile', key: 'main' } as const

function isOf<TCollection extends Snapshot['collection']>(
  collection: TCollection,
) {
  return (snapshot: Snapshot | null): snapshot is SnapshotOf<TCollection> =>
    snapshot?.collection === collection
}

/**
 * The published documents of Home, with `draft` in place of its published
 * version when preview shows one (or added, if it was never published).
 */
async function readHomeSources(
  ctx: QueryCtx,
  draft: Snapshot | null,
): Promise<HomeSources> {
  const [page, scene, profile, projects, milestones, cv] = await Promise.all([
    readPublishedSnapshot(ctx, HOME_PAGE),
    readPublishedSnapshot(ctx, HOME_SCENE),
    readPublishedSnapshot(ctx, PROFILE),
    readPublishedSnapshotsOf(ctx, 'project'),
    readPublishedSnapshotsOf(ctx, 'milestone'),
    readPublishedCv(ctx),
  ])
  const live = [page, scene, profile, ...projects, ...milestones].filter(
    (snapshot) =>
      snapshot !== null &&
      (draft === null || toDocumentPath(snapshot) !== toDocumentPath(draft)),
  )
  const documents = draft === null ? live : [...live, draft]
  return {
    page: documents.find(isOf('page')) ?? null,
    scene: documents.find(isOf('scene')) ?? null,
    profile: documents.find(isOf('profile')) ?? null,
    projects: documents.filter(isOf('project')),
    milestones: documents.filter(isOf('milestone')),
    cvUrl: cv?.url ?? null,
  }
}

function listSnapshots(sources: HomeSources): Snapshot[] {
  const { page, scene, profile, projects, milestones } = sources
  return [page, scene, profile, ...projects, ...milestones].filter(
    (snapshot) => snapshot !== null,
  )
}

/**
 * Home in the asked locales (the page locale, then its fallbacks), from the
 * published documents, or with one draft in place for preview. Every metric
 * its prose references is read once.
 */
export async function readHomeView(
  ctx: QueryCtx,
  locales: HomeRendering['locales'],
  draft: Snapshot | null,
): Promise<HomeView> {
  const sources = await readHomeSources(ctx, draft)
  const metricKeys = listSnapshots(sources)
    .flatMap(toProseFieldsFromSnapshot)
    .flatMap(({ text }) => listReferencedMetricKeys(text))
  const [metrics, largeNumberStyle] = await Promise.all([
    readRenderableMetrics(ctx, metricKeys),
    readLargeNumberStyle(ctx),
  ])
  return composeHomeView(sources, { locales, metrics, largeNumberStyle })
}
