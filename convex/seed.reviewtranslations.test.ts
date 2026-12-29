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

test('a fresh seed publishes its 308 approved texts reviewed, in three languages', async () => {
  const backend = await createSeededBackend()

  const tallies = (await backend.query(api.translations.getOverview, {}))
    .flatMap(({ cells }) => cells)
    .map(({ tally }) => tally)

  expect(tallies.reduce((sum, { toReview }) => sum + toReview, 0)).toBe(0)
  expect(tallies.reduce((sum, { reviewed }) => sum + reviewed, 0)).toBe(924)
})

test('on a deployment seeded before the approval, the step marks the approved texts', async () => {
  const backend = await createSeededBackend()
  // Before the approval no translation carried a mark.
  await backend.run(async (ctx) => {
    const marks = await ctx.db.query('translationMarks').take(2000)
    await Promise.all(marks.map(({ _id }) => ctx.db.delete(_id)))
  })
  expect((await readState(backend, 'subtitle')).state).toBe('to-review')

  const outcome = await backend.mutation(
    internal.seed.markSeedTranslationsReviewed,
    {},
  )

  expect(outcome).toEqual({ marked: 924, left: [] })
  expect((await readState(backend, 'subtitle')).state).toBe('reviewed')
})

test('a translation no longer the approved one goes back to review, and the step lists it', async () => {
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
  expect((await readState(backend, 'title')).state).toBe('reviewed')
})
