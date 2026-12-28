import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import {
  createOwnerBackend,
  saveWrittenProfile,
  type SignedInBackend,
} from './owner.fixture'
import { keepBlockingFindings } from './publish.fixture'

const SUBTITLE = 'Ho scritto {{m:test-files}} test'

beforeEach(() => {
  vi.stubEnv(
    'RESERVED_TERMS_SALT',
    'a-test-salt-that-is-at-least-thirty-two-bytes',
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
})

function createManualMetric(backend: SignedInBackend) {
  return backend.mutation(api.metrics.createMetric, {
    key: 'test-files',
    label: 'file di test',
    unit: 'file di test',
    format: 'at-least',
    source: { kind: 'manual' },
  })
}

async function saveSubtitle(backend: SignedInBackend) {
  return backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'profile',
      key: 'main',
      localeEdit: { locale: 'it', content: { subtitle: SUBTITLE } },
    },
  })
}

function publishProfile(backend: SignedInBackend, revision: number) {
  return backend.mutation(api.content.publish, {
    selection: [{ collection: 'profile', key: 'main', revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
}

test('a reference to a source with no value shows in Controlli and blocks in Pubblica', async () => {
  const backend = await createOwnerBackend()
  await saveWrittenProfile(backend)
  await createManualMetric(backend)
  const { revision } = await saveSubtitle(backend)

  const findings = await backend.query(api.content.getDraftFindings, {
    collection: 'profile',
    key: 'main',
  })
  expect(findings).toContainEqual(
    expect.objectContaining({
      rule: 'metric-without-value',
      field: 'subtitle',
      severity: 'block',
      metricKey: 'test-files',
    }),
  )
  expect(
    keepBlockingFindings(await publishProfile(backend, revision)),
  ).toMatchObject({
    status: 'blocked',
    findings: [{ rule: 'metric-without-value', metricKey: 'test-files' }],
  })
})

test('Panoramica flags live content that uses a source with no value', async () => {
  const backend = await createOwnerBackend()
  await saveWrittenProfile(backend)
  await createManualMetric(backend)
  await backend.mutation(api.metrics.recordManualCount, {
    key: 'test-files',
    value: 750,
    countedAt: Date.now(),
    evidence: 'Conteggio dei file *.test.ts nel repository',
  })
  const { revision } = await saveSubtitle(backend)
  expect(await publishProfile(backend, revision)).toMatchObject({
    status: 'published',
  })
  // The source loses its value after the publish (a reading removed).
  await backend.run(async (ctx) => {
    for (const reading of await ctx.db.query('metricReadings').take(10)) {
      await ctx.db.delete(reading._id)
    }
  })

  const overview = await backend.query(api.overview.getOverview, {})
  // The row names the source, by its label in Fonti.
  expect(overview.liveViolations).toContainEqual(
    expect.objectContaining({
      key: 'main',
      field: 'subtitle',
      rule: 'metric-without-value',
      sourceLabel: 'file di test',
    }),
  )
})
