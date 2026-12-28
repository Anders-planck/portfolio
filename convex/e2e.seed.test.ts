import { ConvexError } from 'convex/values'
import { afterEach, expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import { createAuthBackend, stubLocalOwnerEnv } from './owner.fixture'

afterEach(() => {
  vi.unstubAllEnvs()
})

test('a test backend starts with the seed published and its sources read', async () => {
  stubLocalOwnerEnv()
  const backend = createAuthBackend()

  await backend.mutation(internal.e2e.seedTestDeployment, {})
  await backend.mutation(internal.e2e.seedTestDeployment, {})

  const percorso = await backend.query(api.percorso.getPublished, {
    locales: ['it'],
  })
  expect(percorso.status === 'ready' && percorso.stats[0]?.value).toEqual([
    expect.objectContaining({ kind: 'metric', key: 'sdk-downloads' }),
  ])
  // Run twice, the readings are recorded once.
  const readings = await backend.run((ctx) =>
    ctx.db.query('metricReadings').take(100),
  )
  expect(readings.filter(({ value }) => value === 8489)).toHaveLength(1)
})

test('the test seed refuses to run without the e2e secret', async () => {
  stubLocalOwnerEnv()
  vi.stubEnv('E2E_SIGN_IN_SECRET', '')

  await expect(
    createAuthBackend().mutation(internal.e2e.seedTestDeployment, {}),
  ).rejects.toThrow(ConvexError)
})
