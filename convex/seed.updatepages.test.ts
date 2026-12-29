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

/** The documents as the first seed published them. */
const OLD_EDITS: DraftEdit[] = [
  {
    collection: 'profile',
    key: 'main',
    localeEdit: {
      locale: 'it',
      content: { percorsoTitle: 'Da Ferrara, un passo alla volta.' },
    },
  },
  {
    collection: 'project',
    key: 'wortschatz',
    fields: { colorToken: 'surface' },
  },
  { collection: 'project', key: 'bussola', fields: { colorToken: 'yellow' } },
]

async function publishOldPages(ctx: MutationCtx) {
  const selection = []
  for (const edit of OLD_EDITS) {
    const { revision } = await saveDraftEdit(ctx, edit, 1)
    selection.push({ collection: edit.collection, key: edit.key, revision })
  }
  await publishSelection(
    ctx,
    { selection, note: 'old', requestId: 'test:old-pages' },
    1,
  )
}

async function readColor(ctx: MutationCtx, key: string) {
  const project = await readPublishedSnapshot(ctx, {
    collection: 'project',
    key,
  })
  return project?.collection === 'project' ? project.fields.colorToken : null
}

async function setUp() {
  const convex = convexTest(schema, modules)
  await publishSeed(convex)
  await convex.run(publishOldPages)
  return convex
}

test('updates what the old seed left, and keeps the colour the owner chose', async () => {
  const convex = await setUp()

  const first = await convex.mutation(internal.seed.updateSeedPages, {})
  expect(first).toEqual({
    status: 'updated',
    translations: { written: [], skipped: [] },
  })

  await convex.run(async (ctx) => {
    const profile = await readPublishedSnapshot(ctx, {
      collection: 'profile',
      key: 'main',
    })
    expect(
      profile?.collection === 'profile' &&
        profile.content.find(({ locale }) => locale === 'it')?.percorsoTitle,
    ).toBe('Da Ferrara,\nun passo alla volta.')
    expect(await readColor(ctx, 'wortschatz')).toBe('purple')
    expect(await readColor(ctx, 'bussola')).toBe('yellow')
  })
  const second = await convex.mutation(internal.seed.updateSeedPages, {})
  expect(second).toEqual({
    status: 'up-to-date',
    translations: { written: [], skipped: [] },
  })
})

test('stops on an unpublished draft', async () => {
  const convex = await setUp()
  await convex.run(async (ctx) => {
    await saveDraftEdit(
      ctx,
      {
        collection: 'project',
        key: 'wortschatz',
        fields: { colorToken: 'blue' },
      },
      2,
    )
  })

  const outcome = await convex.mutation(internal.seed.updateSeedPages, {})
  expect(outcome).toMatchObject({ status: 'draft-pending' })
  await convex.run(async (ctx) => {
    expect(await readColor(ctx, 'wortschatz')).toBe('surface')
  })
})
