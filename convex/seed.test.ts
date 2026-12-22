/// <reference types="vite/client" />
import { convexTest } from 'convex-test'
import { expect, test } from 'vitest'

import { api, internal } from './_generated/api'
import { createOwnerBackend } from './owner.fixture'
import { AI_SHARE_METRIC_KEYS } from './model/metrics/seed'
import schema from './schema'
const modules = import.meta.glob('./**/*.ts')

async function readPublishedProfile(backend: ReturnType<typeof convexTest>) {
  const document = await backend.query(api.content.getPublished, {
    collection: 'profile',
    key: 'main',
    locale: 'it',
  })
  return document?.collection === 'profile' ? document : null
}

test('the seed publishes the profile, the projects, then Home, once each', async () => {
  const backend = convexTest(schema, modules)
  await backend.mutation(internal.seed.publishSeedContent, {})
  await backend.mutation(internal.seed.publishSeedContent, {})

  const profile = await readPublishedProfile(backend)
  expect(profile?.collection === 'profile' && profile.fields.name).toBe(
    'Anders Planck',
  )
  expect(profile?.content).toMatchObject({
    titleLine1: 'Software',
    titleLine2: 'Engineer.',
  })
  const releases = await backend.run((ctx) => ctx.db.query('releases').take(10))
  expect(releases.map((release) => release.note)).toEqual([
    'Profilo iniziale',
    'Progetti iniziali',
    'Home iniziale',
  ])
})

test('the seeded Home shows the mockup chapters in order, the first five projects and the timeline oldest first', async () => {
  const backend = convexTest(schema, modules)
  await backend.mutation(internal.seed.publishSeedContent, {})

  const home = await backend.query(api.home.getPublished, { locales: ['it'] })
  if (home.status !== 'ready') {
    throw new Error('Expected the seeded Home')
  }
  expect(home.chapters.map((chapter) => chapter.key)).toEqual([
    'hero',
    'discipline',
    'lavori',
    'ai',
    'percorso',
    'contatti',
  ])
  const keysBySection = home.chapters.map(({ section }) => {
    switch (section.kind) {
      case 'projects':
        return section.slabs.map((slab) => slab.key)
      case 'milestones':
        return section.milestones.map((milestone) => milestone.key)
      default:
        return []
    }
  })
  expect(keysBySection).toContainEqual([
    'madisoft',
    'sdk',
    'expo',
    'pizzeria',
    'leco',
  ])
  expect(keysBySection).toContainEqual([
    'unife',
    'a-cube',
    'madisoft',
    'progetti-miei',
  ])
})

test('the seeded copy has no free numbers (ADR 0004)', async () => {
  const backend = convexTest(schema, modules)
  await backend.mutation(internal.seed.publishSeedContent, {})

  const profile = await readPublishedProfile(backend)
  expect(JSON.stringify(Object.values(profile?.content ?? {}))).not.toMatch(
    /\d/,
  )
  // Publish runs the free-numeral rule over Home's documents too, so the
  // Home release exists only because its copy has none.
  const home = await backend.query(api.home.getPublished, { locales: ['it'] })
  expect(home.status).toBe('ready')
})

test('the seed creates the cms-fonti metrics once, with the manual count', async () => {
  const backend = await createOwnerBackend()
  await backend.mutation(internal.seed.seedMetrics, {})
  await backend.mutation(internal.seed.seedMetrics, {})

  const overview = await backend.query(api.metrics.getSourcesOverview, {})
  expect(overview.metrics.map((metric) => metric.key)).toEqual([
    'sdk-downloads',
    'expo-mtls-downloads',
    'sdk-commits',
    'expo-mtls-commits',
    'leco-test-files',
    'madisoft-prs',
    'leco-commits',
    ...AI_SHARE_METRIC_KEYS,
  ])
  expect(
    overview.metrics.find((metric) => metric.key === 'leco-test-files'),
  ).toMatchObject({
    display: '750+',
    verifiedAt: Date.UTC(2026, 10, 23),
    evidence: 'Conteggio a mano',
  })
  const readings = await backend.run((ctx) =>
    ctx.db.query('metricReadings').take(100),
  )
  expect(readings).toHaveLength(3 + AI_SHARE_METRIC_KEYS.length)
})

test('the seed publishes the mockup note once, past every rule', async () => {
  const backend = convexTest(schema, modules)
  await backend.mutation(internal.seed.publishSeedNote, {})
  await backend.mutation(internal.seed.publishSeedNote, {})

  const cards = await backend.query(api.notes.listPublished, {})
  expect(cards).toMatchObject([{ slug: 'review-agenti', topic: 'ai' }])
  const page = await backend.query(api.notes.getPublished, {
    slug: 'review-agenti',
  })
  expect(page?.translations[0]?.outline.map((entry) => entry.label)).toEqual([
    'Perché leggere il diff',
    '1 · Architettura',
    '2 · Codice morto',
    '3 · Regole perse',
    '4 · Decisioni da solo',
    '5 · Merge tra worktree',
    'Il metodo',
    'Nessuna review è perfetta',
  ])
})
