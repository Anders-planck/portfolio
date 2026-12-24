import type { MutationCtx } from '../../_generated/server'
import { addManualCount, addMetric } from './definitions'
import type { MetricDefinition } from './tables'

/**
 * Seed metrics: only the sources listed in the `cms-fonti` mockup (PLAN →
 * Seed content), with the mockup's packages, repositories and manual count.
 * Automated figures are not seeded: the first refresh reads them.
 * The counts behind the projects' AI share are manual too (`AI_SHARE_COUNTS`).
 *
 * "PR mergiati in Madisoft" and "commit miei in LECO" are read by the mockup
 * from private places it does not name (an organisation, repositories) and
 * that the repository must not hold, so they are manual counts.
 *
 * "a ogni build" in the mockup becomes `daily`: content goes live without a
 * build, so the daily cron is the closest refresh.
 */

const OWNER_GITHUB_LOGIN = 'Anders-planck'

const TRAILER_EVIDENCE =
  'Conteggio dei commit sul ramo principale, trailer Co-Authored-By'
const EVERY_BRANCH_EVIDENCE =
  'Conteggio dei commit su tutti i rami, trailer Co-Authored-By'

/**
 * The commits made with an agent and all commits, counted by the owner for
 * the AI share of a project (the SDK's and expo-mutual-tls's totals are the
 * automated "commit miei" metrics above). Madisoft has no count.
 */
const AI_SHARE_COUNTS = [
  ['sdk-agent-commits', 'commit con un agente nell’SDK', 9],
  ['expo-mtls-agent-commits', 'commit con un agente in expo-mutual-tls', 0],
  ['pizzeria-agent-commits', 'commit con un agente nella pizzeria', 183],
  ['pizzeria-commits', 'commit nella pizzeria', 259],
  ['leco-agent-commits', 'commit con un agente in LECO', 213],
  ['leco-all-commits', 'commit in LECO, di tutti', 1203],
  ['parseur-agent-commits', 'commit con un agente in Parseur', 0],
  ['parseur-commits', 'commit in Parseur', 8],
  ['bussola-agent-commits', 'commit con un agente in Bussola', 541],
  ['bussola-commits', 'commit in Bussola', 650],
  ['comanda-agent-commits', 'commit con un agente in Comanda', 33],
  ['comanda-commits', 'commit in Comanda', 33],
].map(([key, label, value]) => ({
  key: String(key),
  label: String(label),
  value: Number(value),
  evidence: String(key).startsWith('leco-')
    ? EVERY_BRANCH_EVIDENCE
    : TRAILER_EVIDENCE,
}))

const SEED_METRICS: readonly MetricDefinition[] = [
  {
    key: 'sdk-downloads',
    label: 'download/anno SDK e-receipts',
    unit: 'download',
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
    unit: 'download',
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
    unit: 'commit',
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
    unit: 'commit',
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
    unit: 'file di test',
    format: 'at-least',
    source: { kind: 'manual' },
  },
  {
    key: 'madisoft-prs',
    label: 'PR mergiati in Madisoft',
    unit: 'PR',
    format: 'count',
    source: { kind: 'manual' },
  },
  {
    key: 'leco-commits',
    label: 'commit miei in LECO',
    unit: 'commit',
    format: 'count',
    source: { kind: 'manual' },
  },
  ...AI_SHARE_COUNTS.map(({ key, label }) => ({
    key,
    label,
    unit: 'commit',
    format: 'count' as const,
    source: { kind: 'manual' as const },
  })),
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
    evidence: 'Mockup cms-fonti',
  },
  {
    key: 'leco-commits',
    value: 1072,
    evidence: 'Mockup cms-fonti',
  },
  ...AI_SHARE_COUNTS.map(({ key, value, evidence }) => ({
    key,
    value,
    evidence,
  })),
]

/** The seed's unit for a key; the migration of older rows uses it too. */
export function toSeedUnit(key: string) {
  return SEED_METRICS.find((metric) => metric.key === key)?.unit ?? null
}

export const AI_SHARE_METRIC_KEYS = AI_SHARE_COUNTS.map(({ key }) => key)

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
