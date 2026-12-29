import { ConvexError } from 'convex/values'
import { afterEach, expect, test, vi } from 'vitest'

import { internal } from './_generated/api'
import { readPublishedSnapshot } from './model/content/pointers'
import { toTranslationFields } from './model/translations/fields'
import { createAuthBackend, stubLocalOwnerEnv } from './owner.fixture'

const HOME = { collection: 'page' as const, key: 'home' }

afterEach(() => {
  vi.unstubAllEnvs()
})

async function createSeededBackend() {
  stubLocalOwnerEnv()
  const backend = createAuthBackend()
  await backend.mutation(internal.e2e.seedTestDeployment, {})
  return backend
}

/** Home's published English, field by field. */
async function readEnglish(backend: ReturnType<typeof createAuthBackend>) {
  const live = await backend.run((ctx) => readPublishedSnapshot(ctx, HOME))
  return live === null
    ? []
    : toTranslationFields(live, 'en').map(({ text }) => text)
}

test('a translation taken away is published blank, and the seed’s comes back', async () => {
  const backend = await createSeededBackend()
  const seeded = await readEnglish(backend)

  await backend.mutation(internal.e2e.removeTestTranslation, {
    document: HOME,
    locale: 'en',
  })
  expect((await readEnglish(backend)).every((text) => text === '')).toBe(true)

  await backend.mutation(internal.e2e.restoreSeedTranslation, {
    document: HOME,
  })
  expect(await readEnglish(backend)).toEqual(seeded)
  expect(seeded.some((text) => text !== '')).toBe(true)
})

test('taking a translation away refuses without the e2e secret', async () => {
  const backend = await createSeededBackend()
  vi.stubEnv('E2E_SIGN_IN_SECRET', '')

  await expect(
    backend.mutation(internal.e2e.removeTestTranslation, {
      document: HOME,
      locale: 'en',
    }),
  ).rejects.toThrow(ConvexError)
})
