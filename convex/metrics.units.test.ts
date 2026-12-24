import { expect, test } from 'vitest'

import { internal } from './_generated/api'
import { createOwnerBackend } from './owner.fixture'

/**
 * Definitions saved before the unit existed get the seed's unit for their key
 * (decisioni 2e6). No unit is guessed from the label: a key the seed does not
 * have keeps none and is named in the result.
 */

const OLD_KEYS = [
  'sdk-downloads',
  'expo-mtls-downloads',
  'leco-test-files',
  'madisoft-prs',
  'leco-commits',
  'sdk-agent-commits',
  'own-source',
]

test('the migration fills the units of saved definitions by key, once', async () => {
  const backend = await createOwnerBackend()
  await backend.run(async (ctx) => {
    for (const key of OLD_KEYS) {
      await ctx.db.insert('metrics', {
        key,
        label: `vecchio ${key}`,
        format: 'count',
        source: { kind: 'manual' },
        lastAttempt: null,
        createdAt: 0,
      })
    }
    await ctx.db.insert('metrics', {
      key: 'sdk-commits',
      label: 'commit miei nell’SDK',
      unit: 'commit miei',
      format: 'count',
      source: { kind: 'manual' },
      lastAttempt: null,
      createdAt: 0,
    })
  })

  const first = await backend.mutation(internal.metrics.fillMissingUnits, {})
  const second = await backend.mutation(internal.metrics.fillMissingUnits, {})

  expect(first).toEqual({ filled: 6, unknownKeys: ['own-source'] })
  expect(second).toEqual({ filled: 0, unknownKeys: ['own-source'] })
  const units = await backend.run(async (ctx) =>
    Object.fromEntries(
      (await ctx.db.query('metrics').take(20)).map(({ key, unit }) => [
        key,
        unit,
      ]),
    ),
  )
  expect(units).toEqual({
    'sdk-downloads': 'download',
    'expo-mtls-downloads': 'download',
    'leco-test-files': 'file di test',
    'madisoft-prs': 'PR',
    'leco-commits': 'commit',
    'sdk-agent-commits': 'commit',
    'own-source': undefined,
    'sdk-commits': 'commit miei',
  })
})
