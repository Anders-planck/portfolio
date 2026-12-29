/// <reference types="vite/client" />
import { convexTest } from 'convex-test'
import { afterEach, expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import { toDocumentPath } from './model/content/snapshot'
import { toJsonResponse } from './model/metrics/http.fixture'
import { SEED_DOCUMENTS } from './model/seed/documents'
import { readTranslationOverview } from './model/translations/overview'
import schema from './schema'
const modules = import.meta.glob('./**/*.ts')

const NPM = 'https://api.npmjs.org/downloads/point/last-year/@a-cube-io'
const GITHUB = 'https://api.github.com/repos/a-cube-io'
const CONTRIBUTORS = 'contributors?per_page=100&page=1&anon=1'
const SDK_DOWNLOADS_URL = `${NPM}/ereceipts-js-sdk`

/** The four automated sources the seed cites, each answering. */
const ROUTES: Record<string, () => Response> = {
  [SDK_DOWNLOADS_URL]: () => toJsonResponse({ downloads: 8489 }),
  [`${NPM}/expo-mutual-tls`]: () => toJsonResponse({ downloads: 2150 }),
  [`${GITHUB}/ereceipts-js-sdk/${CONTRIBUTORS}`]: () =>
    toJsonResponse([{ login: 'Anders-planck', contributions: 157 }]),
  [`${GITHUB}/expo-mutual-tls/${CONTRIBUTORS}`]: () =>
    toJsonResponse([{ login: 'Anders-planck', contributions: 31 }]),
}

function stubSources(routes: Record<string, () => Response>) {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      const route = routes[url]
      return route === undefined
        ? Promise.reject(new TypeError('fetch failed'))
        : Promise.resolve(route())
    }),
  )
}

async function readPublishedProfile(backend: ReturnType<typeof convexTest>) {
  return backend.query(api.content.getPublished, {
    collection: 'profile',
    key: 'main',
    locale: 'it',
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

test('a new deployment reads its sources, then publishes the seed', async () => {
  const backend = convexTest(schema, modules)
  stubSources(ROUTES)

  await backend.action(internal.seed.seedDeployment, {})

  expect(await readPublishedProfile(backend)).not.toBeNull()
})

// The launch wizard's two commands: every translated seed document is
// published (the unreviewed-AI rule is about what the AI assistant wrote),
// its translations reviewed, as the owner approved them.
test('a new deployment publishes every translated seed document, the note too, none to review', async () => {
  const backend = convexTest(schema, modules)
  stubSources(ROUTES)

  await backend.action(internal.seed.seedDeployment, {})
  await backend.mutation(internal.seed.publishSeedNote, {})

  const published = await backend.run(async (ctx) =>
    (await ctx.db.query('publishedPointers').take(100)).map(toDocumentPath),
  )
  expect(published).toEqual(
    expect.arrayContaining(SEED_DOCUMENTS.map(toDocumentPath)),
  )
  const overview = await backend.run(readTranslationOverview)
  const tallies = overview.flatMap(({ cells }) => cells)
  expect(tallies.reduce((sum, { tally }) => sum + tally.toReview, 0)).toBe(0)
})

test('a source that does not answer stops the seed, named, and a second run resumes', async () => {
  const backend = convexTest(schema, modules)
  stubSources(
    Object.fromEntries(
      Object.entries(ROUTES).filter(([url]) => url !== SDK_DOWNLOADS_URL),
    ),
  )

  await expect(
    backend.action(internal.seed.seedDeployment, {}),
  ).rejects.toThrow('sdk-downloads')
  expect(await readPublishedProfile(backend)).toBeNull()

  stubSources(ROUTES)
  await backend.action(internal.seed.seedDeployment, {})

  expect(await readPublishedProfile(backend)).not.toBeNull()
})
