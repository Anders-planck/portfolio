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

const modules = import.meta.glob('./**/*.ts')

const OLD_STATS = [
  { label: 'Download/anno · SDK', value: '{{m:sdk-downloads}}' },
  {
    label: 'Download/anno · expo-mutual-tls',
    value: '{{m:expo-mtls-downloads}}',
  },
  { label: 'Lauree', value: 'Università di Ferrara' },
  { label: 'Lingue', value: 'Francese, italiano, inglese' },
]
const OLD_BULLETS = [
  'Confini tra moduli e accessibilità bloccanti nel lint',
  'Regole e skill per gli agenti AI del frontend',
]

const toItalian = (
  collection: 'profile' | 'milestone',
  key: string,
  content: Record<string, unknown>,
) =>
  ({
    collection,
    key,
    localeEdit: { locale: 'it', content },
  }) as DraftEdit

/** The lead still spoke of the Block, which phones do not have. */
const OLD_LEAD =
  'Aziende, lauree e i miei progetti fuori orario. Scorri: ogni tappa è una faccia del blocco.'

/** Percorso's documents as the earlier seed published them. */
const OLD_EDITS = [
  toItalian('profile', 'main', {
    languages: 'Francese madrelingua · italiano · inglese',
    percorsoOpeningIndexLabel: '',
    percorsoClosingIndexLabel: '',
    percorsoLead: OLD_LEAD,
    stats: OLD_STATS,
  }),
  toItalian('milestone', 'unife', { indexLabel: '', percorsoTitle: '' }),
  toItalian('milestone', 'progetti-miei', { percorsoTitle: '' }),
  toItalian('milestone', 'madisoft', { bullets: OLD_BULLETS }),
]

async function publish(ctx: MutationCtx, edits: DraftEdit[], note: string) {
  const selection = []
  for (const edit of edits) {
    const { revision } = await saveDraftEdit(ctx, edit, 1)
    selection.push({ collection: edit.collection, key: edit.key, revision })
  }
  await publishSelection(ctx, { selection, note, requestId: note }, 1)
}

async function setUp(edits: DraftEdit[] = OLD_EDITS) {
  const convex = convexTest(schema, modules)
  await publishSeed(convex)
  await convex.run((ctx) => publish(ctx, edits, 'test:old-percorso'))
  return convex
}

async function readItalian(
  ctx: MutationCtx,
  collection: 'profile' | 'milestone',
  key: string,
) {
  const snapshot = await readPublishedSnapshot(ctx, { collection, key })
  const content: readonly { locale: string }[] = snapshot?.content ?? []
  return content.find(({ locale }) => locale === 'it')
}

test('brings an earlier Percorso up to the mockup, once', async () => {
  const convex = await setUp()
  // The earlier seed had no metric for the two private figures.
  await convex.run(async (ctx) => {
    for (const metric of await ctx.db.query('metrics').take(20)) {
      if (metric.key === 'madisoft-prs') {
        await ctx.db.delete('metrics', metric._id)
      }
    }
  })

  const first = await convex.mutation(internal.seed.updateSeedPages, {})
  const second = await convex.mutation(internal.seed.updateSeedPages, {})

  expect([first.status, second.status]).toEqual(['updated', 'up-to-date'])
  await convex.run(async (ctx) => {
    expect(await readItalian(ctx, 'profile', 'main')).toMatchObject({
      languages: 'Francese madrelingua · italiano · inglese.',
      percorsoOpeningIndexLabel: 'Inizio',
      percorsoClosingIndexLabel: 'Competenze',
      percorsoLead: 'Aziende, lauree e i miei progetti fuori orario.',
      stats: [{}, { value: 'Unife' }, { value: 'FR · IT · EN' }, {}],
    })
    expect(await readItalian(ctx, 'milestone', 'unife')).toMatchObject({
      indexLabel: 'Studi',
      percorsoTitle: 'Università di Ferrara',
    })
    expect(await readItalian(ctx, 'milestone', 'madisoft')).toMatchObject({
      bullets: ['{{m:madisoft-prs}} PR mergiati', ...OLD_BULLETS],
    })
  })
})

test('leaves what the owner rewrote', async () => {
  const convex = await setUp([
    toItalian('profile', 'main', {
      languages: 'Tre lingue',
      percorsoLead: 'La mia storia.',
    }),
    toItalian('milestone', 'unife', { indexLabel: 'Unife, studi' }),
    toItalian('milestone', 'madisoft', { bullets: ['Mio'] }),
  ])

  await convex.mutation(internal.seed.updateSeedPages, {})

  await convex.run(async (ctx) => {
    expect(await readItalian(ctx, 'profile', 'main')).toMatchObject({
      languages: 'Tre lingue',
      percorsoLead: 'La mia storia.',
    })
    expect(await readItalian(ctx, 'milestone', 'unife')).toMatchObject({
      indexLabel: 'Unife, studi',
    })
    expect(await readItalian(ctx, 'milestone', 'madisoft')).toMatchObject({
      bullets: ['Mio'],
    })
  })
})

test('stops while a document it would change has unpublished edits', async () => {
  const convex = await setUp()
  await convex.run((ctx) =>
    saveDraftEdit(
      ctx,
      toItalian('milestone', 'madisoft', { note: 'In bozza' }),
      2,
    ),
  )

  const outcome = await convex.mutation(internal.seed.updateSeedPages, {})

  expect(outcome.status).toBe('draft-pending')
  await convex.run(async (ctx) => {
    expect(await readItalian(ctx, 'milestone', 'unife')).toMatchObject({
      percorsoTitle: '',
    })
  })
})
