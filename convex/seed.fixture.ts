import type { TestConvex } from 'convex-test'

import { internal } from './_generated/api'
import { recordTestReadings } from './model/metrics/testreadings'
import type schema from './schema'

type SeedBackend = Pick<TestConvex<typeof schema>, 'mutation' | 'run'>

/**
 * The seed as a deployment has it: its metrics, a reading of each automated
 * source (the mockups' figures, as on the e2e backend), then the content.
 */
export async function publishSeed(backend: SeedBackend) {
  await backend.mutation(internal.seed.seedMetrics, {})
  await backend.run((ctx) => recordTestReadings(ctx, Date.now()))
  await backend.mutation(internal.seed.publishSeedContent, {})
}
