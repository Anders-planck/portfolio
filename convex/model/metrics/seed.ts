import type { MutationCtx } from '../../_generated/server'
import { addManualCount, addMetric } from './definitions'
import type { MetricDefinition } from './tables'

/**
 * Seed metrics: only the sources listed in the `cms-fonti` mockup (PLAN →
 * Seed content), with the mockup's packages, repositories and manual count.
 * Automated figures are not seeded: the first refresh reads them.
 *
 * "PR mergiati in Madisoft" and "commit miei in LECO" are read by the mockup
 * from private places it does not name (an organisation, repositories) and
 * that the repository must not hold, so they are manual counts.
 *
 * "a ogni build" in the mockup becomes `daily`: content goes live without a
 * build, so the daily cron is the closest refresh.
 */

const OWNER_GITHUB_LOGIN = 'Anders-planck'

const SEED_METRICS: readonly MetricDefinition[] = [
  {
    key: 'sdk-downloads',
    label: 'download/anno SDK e-receipts',
    format: 'count',
    source: {
      kind: 'npm',
      packageName: '@a-cube-io/ereceipts-js-sdk',
      cadence: 'daily',
    },
  },
  {
    key: 'expo-mtls-downloads',
    label: 'download/anno expo-mutual-tls',
    format: 'count',
    source: {
      kind: 'npm',
      packageName: '@a-cube-io/expo-mutual-tls',
      cadence: 'daily',
    },
  },
  {
    key: 'sdk-commits',
    label: 'commit miei nell’SDK',
    format: 'count-of-total',
    source: {
      kind: 'github-commits',
      repos: ['a-cube-io/ereceipts-js-sdk'],
      login: OWNER_GITHUB_LOGIN,
      needsToken: false,
      cadence: 'daily',
    },
  },
  {
    key: 'expo-mtls-commits',
    label: 'commit miei in expo-mutual-tls',
    format: 'count-of-total',
    source: {
      kind: 'github-commits',
      repos: ['a-cube-io/expo-mutual-tls'],
      login: OWNER_GITHUB_LOGIN,
      needsToken: false,
      cadence: 'daily',
    },
  },
  {
    key: 'leco-test-files',
    label: 'file di test in LECO',
    format: 'at-least',
    source: { kind: 'manual' },
  },
  {
    key: 'madisoft-prs',
    label: 'PR mergiati in Madisoft',
    format: 'count',
    source: { kind: 'manual' },
  },
  {
    key: 'leco-commits',
    label: 'commit miei in LECO',
    format: 'count',
    source: { kind: 'manual' },
  },
]

/**
 * The mockup's manual counts, as of its 23 Nov 2026: 750+ test files, and
 * the two figures of its private sources.
 */
const COUNTED_AT = Date.UTC(2026, 10, 23)
const MANUAL_COUNTS = [
  { key: 'leco-test-files', value: 750, evidence: 'Conteggio a mano' },
  {
    key: 'madisoft-prs',
    value: 282,
    evidence: 'Mockup cms-fonti, al 23 nov 2026',
  },
  {
    key: 'leco-commits',
    value: 1072,
    evidence: 'Mockup cms-fonti, al 23 nov 2026',
  },
]

/**
 * Creates each seed metric that is not there yet, with its manual count, so
 * retries are safe and the owner's edits are never overwritten.
 */
export async function addMissingSeedMetrics(
  ctx: MutationCtx,
  keys: readonly string[],
  now: number,
) {
  for (const definition of SEED_METRICS) {
    const existing = await ctx.db
      .query('metrics')
      .withIndex('by_key', (query) => query.eq('key', definition.key))
      .first()
    if (!keys.includes(definition.key) || existing !== null) {
      continue
    }
    const outcome = await addMetric(ctx, definition, now)
    if (outcome.kind === 'rejected') {
      throw new Error(`Seed metric ${definition.key} was rejected`)
    }
    const count = MANUAL_COUNTS.find(({ key }) => key === definition.key)
    if (count !== undefined) {
      const counted = await addManualCount(
        ctx,
        { ...count, countedAt: COUNTED_AT },
        now,
      )
      if (counted.kind === 'rejected') {
        throw new Error(`The seed count of ${count.key} was rejected`)
      }
    }
  }
}

/** Creates the seed metrics, unless any metric exists. */
export async function seedMetricsOnce(ctx: MutationCtx, now: number) {
  if ((await ctx.db.query('metrics').first()) !== null) {
    return
  }
  await addMissingSeedMetrics(
    ctx,
    SEED_METRICS.map(({ key }) => key),
    now,
  )
}
