import type { QueryCtx } from '../../_generated/server'
import {
  readPublishedSnapshot,
  readPublishedSnapshotsOf,
} from '../content/pointers'
import { toProseFieldsFromSnapshot } from '../content/prose'
import type { Snapshot, SnapshotOf } from '../content/snapshot'
import type { HomeRendering } from '../home/sources'
import { readLargeNumberStyle } from '../metrics/readings'
import { listReferencedMetricKeys } from '../metrics/references'
import { readRenderableMetrics } from '../metrics/renderable'
import { composePercorsoView, type PercorsoSources } from './compose'
import type { PercorsoView } from './view'

async function readPercorsoSources(ctx: QueryCtx): Promise<PercorsoSources> {
  const [profile, milestones] = await Promise.all([
    readPublishedSnapshot(ctx, { collection: 'profile', key: 'main' }),
    readPublishedSnapshotsOf(ctx, 'milestone'),
  ])
  return {
    profile: profile?.collection === 'profile' ? profile : null,
    milestones: milestones.filter(
      (snapshot): snapshot is SnapshotOf<'milestone'> =>
        snapshot.collection === 'milestone',
    ),
  }
}

function listSnapshots({ profile, milestones }: PercorsoSources): Snapshot[] {
  return profile === null ? [...milestones] : [profile, ...milestones]
}

/**
 * Percorso in the asked locales (the page locale, then its fallbacks) from
 * the published Profile and steps. Every metric its prose references is read
 * once.
 */
export async function readPercorsoView(
  ctx: QueryCtx,
  locales: HomeRendering['locales'],
): Promise<PercorsoView> {
  const sources = await readPercorsoSources(ctx)
  const metricKeys = listSnapshots(sources)
    .flatMap(toProseFieldsFromSnapshot)
    .flatMap(({ text }) => listReferencedMetricKeys(text))
  const [metrics, largeNumberStyle] = await Promise.all([
    readRenderableMetrics(ctx, metricKeys),
    readLargeNumberStyle(ctx),
  ])
  return composePercorsoView(sources, { locales, metrics, largeNumberStyle })
}
