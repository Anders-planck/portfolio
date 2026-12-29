import { expect, test } from 'vitest'

import { api, internal } from './_generated/api'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'
import { publishSeed } from './seed.fixture'

const SDK = { collection: 'project' as const, key: 'sdk' }

async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await publishSeed(backend)
  await backend.mutation(internal.seed.publishSeedNote, {})
  return backend
}

async function readState(backend: SignedInBackend, field: string) {
  const document = await backend.query(api.translations.getDocument, {
    document: SDK,
    locale: 'en',
  })
  if (document.status !== 'ready') {
    throw new Error('The seed has the SDK project')
  }
  return {
    revision: document.revision,
    state: document.rows.find((row) => row.field === field)?.state,
  }
}

test('until the yes, every seed translation is to review', async () => {
  const backend = await createSeededBackend()
  expect((await readState(backend, 'subtitle')).state).toBe('to-review')
})

test('the yes marks reviewed the translations still as in the table', async () => {
  const backend = await createSeededBackend()

  const outcome = await backend.mutation(
    internal.seed.markSeedTranslationsReviewed,
    {},
  )

  expect(outcome.left).toEqual([])
  expect(outcome.marked).toBeGreaterThan(0)
  expect((await readState(backend, 'subtitle')).state).toBe('reviewed')
})

test('a translation changed before the yes stays to review, listed', async () => {
  const backend = await createSeededBackend()
  const { revision } = await readState(backend, 'subtitle')
  await backend.mutation(api.translations.saveText, {
    document: SDK,
    locale: 'en',
    field: 'subtitle',
    text: 'Another subtitle.',
    revision,
  })

  const outcome = await backend.mutation(
    internal.seed.markSeedTranslationsReviewed,
    {},
  )

  expect(outcome.left).toEqual(['project/sdk subtitle en'])
  expect((await readState(backend, 'subtitle')).state).toBe('to-review')
})

test('a translation changed after the yes goes back to review', async () => {
  const backend = await createSeededBackend()
  await backend.mutation(internal.seed.markSeedTranslationsReviewed, {})
  const { revision } = await readState(backend, 'subtitle')

  await backend.mutation(api.translations.saveText, {
    document: SDK,
    locale: 'en',
    field: 'subtitle',
    text: 'Another subtitle.',
    revision,
  })

  expect((await readState(backend, 'subtitle')).state).toBe('to-review')
  expect((await readState(backend, 'title')).state).toBe('reviewed')
})
