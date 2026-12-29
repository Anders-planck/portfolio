/// <reference types="vite/client" />
import { convexTest } from 'convex-test'
import { expect, test } from 'vitest'

import { internal } from './_generated/api'
import type { MutationCtx } from './_generated/server'
import { readDraftSnapshot, saveDraftEdit } from './model/content/drafts'
import { publishSelection } from './model/content/releases'
import { HOME_PAGE, HOME_SCENE } from './model/home/read'
import schema from './schema'
import { publishSeed } from './seed.fixture'

const modules = import.meta.glob('./**/*.ts')

const OLD_TITLES: Record<string, string> = {
  discipline: 'Gli strati dello stesso lavoro.',
  ai: 'Gli agenti propongono, io rivedo.',
  percorso: 'Da Ferrara, un passo alla volta.',
  contatti: 'Parliamo del tuo progetto.',
}

async function readHomeDrafts(ctx: MutationCtx) {
  const page = await readDraftSnapshot(ctx, HOME_PAGE)
  const scene = await readDraftSnapshot(ctx, HOME_SCENE)
  if (page?.collection !== 'page' || scene?.collection !== 'scene') {
    throw new Error('Expected the seeded Home drafts')
  }
  const copy = page.content.find(({ locale }) => locale === 'it')
  return { chapters: copy?.chapters ?? [], scene }
}

/**
 * Puts the Home back as the first seed published it: titles on one line, no
 * index labels, no stage per chapter. `ownerTitle` is a title the owner wrote.
 */
async function publishOldHome(ctx: MutationCtx, ownerTitle?: string) {
  const { chapters, scene } = await readHomeDrafts(ctx)
  const page = await saveDraftEdit(
    ctx,
    {
      ...HOME_PAGE,
      localeEdit: {
        locale: 'it',
        content: {
          chapters: chapters.map((chapter) => ({
            ...chapter,
            indexLabel: '',
            title:
              chapter.chapterKey === 'ai' && ownerTitle !== undefined
                ? ownerTitle
                : (OLD_TITLES[chapter.chapterKey] ?? chapter.title),
          })),
        },
      },
    },
    1,
  )
  const motion = await saveDraftEdit(
    ctx,
    {
      ...HOME_SCENE,
      fields: {
        chapterMotion: scene.fields.chapterMotion.map(
          ({ chapterKey, turnDeg, scale }) => ({ chapterKey, turnDeg, scale }),
        ),
      },
    },
    1,
  )
  await publishSelection(
    ctx,
    {
      selection: [
        { ...HOME_PAGE, revision: page.revision },
        { ...HOME_SCENE, revision: motion.revision },
      ],
      note: 'old',
      requestId: 'test:old-home',
    },
    1,
  )
}

/** Releases and draft revisions: what a no-op run leaves as they are. */
async function countWrites(ctx: MutationCtx) {
  const releases = await ctx.db.query('releases').take(20)
  const page = await ctx.db.query('pages').take(1)
  const scene = await ctx.db.query('scenes').take(1)
  return [releases.length, page[0]?.revision, scene[0]?.revision]
}

async function seedOldHome(ownerTitle?: string) {
  const backend = convexTest(schema, modules)
  await publishSeed(backend)
  await backend.run((ctx) => publishOldHome(ctx, ownerTitle))
  return backend
}

test('an old published Home gets the new titles, labels and scene, once', async () => {
  const backend = await seedOldHome()
  expect(await backend.mutation(internal.seed.updateSeedHome, {})).toEqual({
    status: 'updated',
    translations: { written: [], skipped: [] },
  })
  const { chapters, scene } = await backend.run(readHomeDrafts)
  const byKey = new Map(
    chapters.map((chapter) => [chapter.chapterKey, chapter]),
  )
  expect(byKey.get('ai')?.title).toBe('Gli agenti propongono,\nio rivedo.')
  expect(byKey.get('lavori')?.indexLabel).toBe('Lavori')
  expect(scene.fields.chapterMotion[2]?.arrangement).toBe('gallery')
  const before = await backend.run(countWrites)
  expect(await backend.mutation(internal.seed.updateSeedHome, {})).toEqual({
    status: 'up-to-date',
    translations: { written: [], skipped: [] },
  })
  expect(await backend.run(countWrites)).toEqual(before)
})

test('a title the owner wrote is left alone', async () => {
  const backend = await seedOldHome('Il mio titolo')
  await backend.mutation(internal.seed.updateSeedHome, {})
  const { chapters } = await backend.run(readHomeDrafts)
  expect(chapters.find(({ chapterKey }) => chapterKey === 'ai')?.title).toBe(
    'Il mio titolo',
  )
})

test('unpublished changes stop the update and stay unpublished', async () => {
  const backend = await seedOldHome()
  await backend.run((ctx) =>
    saveDraftEdit(ctx, { ...HOME_SCENE, fields: { tiltDeg: 21 } }, 2),
  )
  expect(await backend.mutation(internal.seed.updateSeedHome, {})).toEqual({
    status: 'draft-pending',
    documents: ['scene/home'],
  })
})

test('with no published Home there is nothing to update', async () => {
  const backend = convexTest(schema, modules)
  expect(await backend.mutation(internal.seed.updateSeedHome, {})).toEqual({
    status: 'not-published',
  })
})
