/// <reference types="vite/client" />
import { convexTest } from 'convex-test'
import { expect, test } from 'vitest'

import { internal } from './_generated/api'
import type { MutationCtx } from './_generated/server'
import { type DraftEdit, saveDraftEdit } from './model/content/drafts'
import { readPublishedSnapshot } from './model/content/pointers'
import { publishSelection } from './model/content/releases'
import schema from './schema'
import { publishSeed } from './seed.fixture'
import { forgetEarlierVersions } from './seed.old.fixture'

const modules = import.meta.glob('./**/*.ts')

const OLD_LECO_STATS = [
  { label: 'File di test', value: '{{m:leco-test-files}}' },
]
const BLANK = { whenText: '', sourceText: '' }
const CURLY_LIMITS = [
  'Non ci sono ancora metriche d’uso pubbliche.',
  'Costruito fuori orario: volume alto, una persona sola.',
]

/** Projects as the earlier seed published them. */
const OLD_EDITS: DraftEdit[] = [
  {
    collection: 'project',
    key: 'madisoft',
    fields: { tagColorToken: '' },
    localeEdit: { locale: 'it', content: { ...BLANK, stats: [] } },
  },
  {
    collection: 'project',
    key: 'leco',
    fields: { tagColorToken: '', lastStepColorToken: '' },
    localeEdit: {
      locale: 'it',
      content: { ...BLANK, stats: OLD_LECO_STATS, limits: CURLY_LIMITS },
    },
  },
]

async function publish(ctx: MutationCtx, edits: DraftEdit[], note: string) {
  const selection = []
  for (const edit of edits) {
    const { revision } = await saveDraftEdit(ctx, edit, 1)
    selection.push({ collection: edit.collection, key: edit.key, revision })
  }
  await publishSelection(ctx, { selection, note, requestId: note }, 1)
}

async function setUp(edits: DraftEdit[]) {
  const convex = convexTest(schema, modules)
  await publishSeed(convex)
  await convex.run((ctx) => publish(ctx, edits, 'test:old-projects'))
  return convex
}

async function readProject(ctx: MutationCtx, key: string) {
  const snapshot = await readPublishedSnapshot(ctx, {
    collection: 'project',
    key,
  })
  if (snapshot?.collection !== 'project') {
    throw new Error(`no published project ${key}`)
  }
  const italian = snapshot.content.find(({ locale }) => locale === 'it')
  return { fields: snapshot.fields, italian }
}

test('gives earlier projects their page colours, texts and figures, once', async () => {
  const convex = await setUp(OLD_EDITS)

  await convex.run((ctx) => forgetEarlierVersions(ctx))

  const first = await convex.mutation(internal.seed.updateSeedPages, {})
  const second = await convex.mutation(internal.seed.updateSeedPages, {})

  expect([first.status, second.status]).toEqual(['updated', 'up-to-date'])
  await convex.run(async (ctx) => {
    expect(await readProject(ctx, 'madisoft')).toMatchObject({
      fields: { tagColorToken: 'accent' },
      italian: {
        sourceText: 'Fonte: GitHub (repo privato)',
        stats: [{ value: '{{m:madisoft-prs}}' }],
      },
    })
    expect(await readProject(ctx, 'leco')).toMatchObject({
      fields: { tagColorToken: 'neutral', lastStepColorToken: 'orange' },
      italian: {
        stats: [{ value: '{{m:leco-commits}}' }, OLD_LECO_STATS[0]],
        limits: CURLY_LIMITS.map((limit) => limit.replace('’', "'")),
      },
    })
  })
})

test('keeps what the owner chose', async () => {
  const own = [{ label: 'Test', value: 'tanti' }]
  const convex = await setUp([
    {
      collection: 'project',
      key: 'leco',
      fields: { tagColorToken: 'blue', lastStepColorToken: '' },
      localeEdit: {
        locale: 'it',
        content: { whenText: 'Da sempre', sourceText: '', stats: own },
      },
    },
  ])

  await convex.run((ctx) => forgetEarlierVersions(ctx))

  await convex.mutation(internal.seed.updateSeedPages, {})

  await convex.run(async (ctx) => {
    expect(await readProject(ctx, 'leco')).toMatchObject({
      fields: { tagColorToken: 'blue', lastStepColorToken: 'orange' },
      italian: { whenText: 'Da sempre', stats: own },
    })
  })
})

test('gives earlier projects the links and the AI share, once', async () => {
  const convex = await setUp([
    {
      collection: 'project',
      key: 'leco',
      fields: {
        links: { repo: '', npm: '', live: '' },
        aiShare: { countMetricKey: '', totalMetricKey: '' },
      },
      localeEdit: {
        locale: 'it',
        content: {
          aiShareLabel: '',
          aiDev: 'AGENTS.md e CLAUDE.md in ogni repo, CI obbligatoria.',
          whenText: 'apr–ago 2026 · sere e weekend · leco.app',
        },
      },
    },
    {
      collection: 'project',
      key: 'bussola',
      fields: {
        links: { repo: '', npm: '', live: 'https://example.com' },
        aiShare: { countMetricKey: 'sdk-commits', totalMetricKey: '' },
      },
      localeEdit: { locale: 'it', content: { aiDev: 'Parole mie.' } },
    },
  ])

  await convex.run((ctx) => forgetEarlierVersions(ctx))

  await convex.mutation(internal.seed.updateSeedPages, {})

  await convex.run(async (ctx) => {
    expect(await readProject(ctx, 'leco')).toMatchObject({
      fields: {
        links: { repo: '', npm: '', live: 'https://leco.app' },
        aiShare: {
          countMetricKey: 'leco-agent-commits',
          totalMetricKey: 'leco-all-commits',
        },
      },
      italian: {
        whenText: 'apr–ago 2026 · sere e weekend',
        aiShareLabel: 'dei commit co-firmati con Claude',
        aiDev:
          'AGENTS.md e CLAUDE.md in ogni repo, CI obbligatoria; {{m:leco-agent-commits}} commit su {{m:leco-all-commits}} co-firmati con Claude.',
      },
    })
    // What the owner chose stays.
    expect(await readProject(ctx, 'bussola')).toMatchObject({
      fields: {
        links: { live: 'https://example.com' },
        aiShare: { countMetricKey: 'sdk-commits' },
      },
      italian: { aiDev: 'Parole mie.' },
    })
  })
})

test('gives earlier projects the figures their metrics now back, once', async () => {
  const convex = await setUp([
    {
      collection: 'project',
      key: 'pizzeria',
      localeEdit: {
        locale: 'it',
        content: { stats: [{ label: 'CI', value: 'su ogni PR' }] },
      },
    },
    {
      collection: 'project',
      key: 'bussola',
      localeEdit: { locale: 'it', content: { stats: [] } },
    },
  ])
  await convex.run((ctx) => forgetEarlierVersions(ctx))

  await convex.mutation(internal.seed.updateSeedPages, {})
  const second = await convex.mutation(internal.seed.updateSeedPages, {})

  expect(second.status).toBe('up-to-date')
  await convex.run(async (ctx) => {
    expect((await readProject(ctx, 'pizzeria')).italian?.stats).toEqual([
      {
        label: 'Co-firmati con Claude',
        value: '{{m:pizzeria-agent-commits}}',
      },
      { label: 'CI', value: 'su ogni PR' },
    ])
    expect((await readProject(ctx, 'bussola')).italian?.stats).toEqual([
      { label: 'Commit', value: '{{m:bussola-commits}}' },
    ])
  })
})

test('leaves empty what the owner emptied', async () => {
  const cleared = {
    fields: {
      tagColorToken: '' as const,
      links: { repo: '', npm: '', live: '' },
      aiShare: { countMetricKey: '', totalMetricKey: '' },
    },
    localeEdit: {
      locale: 'it' as const,
      content: {
        whenText: '',
        sourceText: '',
        aiShareLabel: '',
        stats: [],
      },
    },
  }
  const convex = await setUp([
    { collection: 'project', key: 'leco', ...cleared },
    { collection: 'project', key: 'bussola', ...cleared },
  ])

  await convex.mutation(internal.seed.updateSeedPages, {})

  await convex.run(async (ctx) => {
    for (const key of ['leco', 'bussola']) {
      const project = await readProject(ctx, key)
      expect(project.italian).toMatchObject(cleared.localeEdit.content)
      expect(project.fields).toMatchObject(cleared.fields)
    }
  })
})
