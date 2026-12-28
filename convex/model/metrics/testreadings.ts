import type { MutationCtx } from '../../_generated/server'
import { findMetricByKey, readLatestReading } from './readings'

/**
 * The mockups' figures of the automated sources the seed cites, for a
 * backend that never reads them (the e2e and the unit tests, no network):
 * sdk and expo downloads and commits, as of 23 November 2026.
 */
export const TEST_READINGS = [
  { key: 'sdk-downloads', value: 8489, total: null },
  { key: 'expo-mtls-downloads', value: 2150, total: null },
  { key: 'sdk-commits', value: 157, total: 157 },
  { key: 'expo-mtls-commits', value: 31, total: 31 },
] as const
const TEST_READINGS_AT = Date.UTC(2026, 10, 23)
const TEST_EVIDENCE = 'Lettura di prova dei test'

/**
 * Gives each of those metrics its figure, unless it has a reading already,
 * so it is safe to run again. A metric that is not there is left out: a
 * reference to it fails its own rule.
 */
export async function recordTestReadings(ctx: MutationCtx, now: number) {
  for (const { key, value, total } of TEST_READINGS) {
    const metric = await findMetricByKey(ctx, key)
    if (
      metric === null ||
      (await readLatestReading(ctx, metric._id)) !== null
    ) {
      continue
    }
    await ctx.db.insert('metricReadings', {
      metricId: metric._id,
      value,
      total,
      verifiedAt: TEST_READINGS_AT,
      evidence: TEST_EVIDENCE,
      recordedAt: now,
    })
  }
}
