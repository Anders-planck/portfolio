/// <reference types="vite/client" />
import { convexTest } from 'convex-test'
import { expect, test } from 'vitest'

import { internal } from './_generated/api'
import type { MutationCtx } from './_generated/server'
import { readDraftRevision, saveDraftEdit } from './model/content/drafts'
import { readPublishedSnapshot } from './model/content/pointers'
import { publishSelection } from './model/content/releases'
import { saveTranslation } from './model/translations/save'
import schema from './schema'
import { publishSeed } from './seed.fixture'

const modules = import.meta.glob('./**/*.ts')

const SDK = { collection: 'project' as const, key: 'sdk' }
const SEED_SUBTITLE =
  'A TypeScript library for Node and React Native: same logic, one adapter per platform, mTLS on mobile.'

async function publishDraft(ctx: MutationCtx) {
  const revision = (await readDraftRevision(ctx, SDK)) ?? 0
  await publishSelection(
    ctx,
    {
      selection: [{ ...SDK, revision }],
      note: 'test',
      requestId: `test:sdk:${String(revision)}`,
    },
    1,
  )
}

/** The SDK project as a deployment published before the translations has it. */
async function publishItalianOnly(ctx: MutationCtx) {
  const project = await ctx.db
    .query('projects')
    .withIndex('by_key', (query) => query.eq('key', SDK.key))
    .unique()
  if (project === null) {
    throw new Error('The seed has the SDK project')
  }
  await ctx.db.patch(project._id, {
    content: project.content.filter(({ locale }) => locale === 'it'),
    revision: project.revision + 1,
  })
  await publishDraft(ctx)
}

/** A text the owner wrote, in English, and published. */
async function publishOwnerTitle(ctx: MutationCtx) {
  const revision = (await readDraftRevision(ctx, SDK)) ?? 0
  await saveTranslation(
    ctx,
    {
      document: SDK,
      locale: 'en',
      field: 'title',
      text: 'My SDK',
      revision,
    },
    1,
  )
  await publishDraft(ctx)
}

async function readEnglish(ctx: MutationCtx) {
  const live = await readPublishedSnapshot(ctx, SDK)
  return live?.collection === 'project'
    ? live.content.find(({ locale }) => locale === 'en')
    : undefined
}

async function setUp() {
  const convex = convexTest(schema, modules)
  await publishSeed(convex)
  await convex.run(publishItalianOnly)
  await convex.run(publishOwnerTitle)
  return convex
}

const update = (convex: Awaited<ReturnType<typeof setUp>>, dryRun = false) =>
  convex.mutation(internal.seed.updateSeedPages, { dryRun })

test('fills only the blank translations, never a text the owner wrote', async () => {
  const convex = await setUp()

  const outcome = await update(convex)

  expect(outcome).toMatchObject({ status: 'updated' })
  const written = 'translations' in outcome ? outcome.translations.written : []
  expect(written).toContain('project/sdk subtitle en')
  expect(written).toContain('project/sdk subtitle de')
  expect(written).not.toContain('project/sdk title en')
  const english = await convex.run(readEnglish)
  expect(english?.title).toBe('My SDK')
  expect(english?.subtitle).toBe(SEED_SUBTITLE)
})

test('skips and lists a field whose Italian is no longer the seed’s', async () => {
  const convex = await setUp()
  await convex.run(async (ctx) => {
    await saveDraftEdit(
      ctx,
      {
        ...SDK,
        localeEdit: { locale: 'it', content: { subtitle: 'Un mio testo.' } },
      },
      1,
    )
    await publishDraft(ctx)
  })

  const outcome = await update(convex)

  expect(outcome).toMatchObject({
    translations: { skipped: ['project/sdk subtitle'] },
  })
  expect((await convex.run(readEnglish))?.subtitle).toBe('')
})

test('stops while a translated document has unpublished changes', async () => {
  const convex = await setUp()
  await convex.run((ctx) =>
    saveDraftEdit(
      ctx,
      { ...SDK, localeEdit: { locale: 'it', content: { line: 'Bozza' } } },
      1,
    ),
  )

  expect(await update(convex)).toEqual({
    status: 'draft-pending',
    documents: ['project/sdk'],
  })
  expect((await convex.run(readEnglish))?.subtitle).toBe('')
})

test('a second run writes nothing', async () => {
  const convex = await setUp()
  await update(convex)
  const releases = () =>
    convex.run(async (ctx) => (await ctx.db.query('releases').take(100)).length)
  const before = await releases()

  expect(await update(convex)).toEqual({
    status: 'up-to-date',
    translations: { written: [], skipped: [] },
  })
  expect(await releases()).toBe(before)
})

test('a dry run lists what it would write and writes nothing', async () => {
  const convex = await setUp()

  const outcome = await update(convex, true)

  expect(outcome).toMatchObject({ status: 'dry-run', documents: [] })
  const written = 'translations' in outcome ? outcome.translations.written : []
  expect(written).toContain('project/sdk subtitle fr')
  expect((await convex.run(readEnglish))?.subtitle).toBe('')
})

test('the Home update brings the translations of the scene', async () => {
  const convex = convexTest(schema, modules)
  await publishSeed(convex)
  await convex.run(async (ctx) => {
    const scene = await ctx.db
      .query('scenes')
      .withIndex('by_key', (query) => query.eq('key', 'home'))
      .unique()
    if (scene === null) {
      throw new Error('The seed has the Home scene')
    }
    await ctx.db.patch(scene._id, {
      content: scene.content.filter(({ locale }) => locale === 'it'),
      revision: scene.revision + 1,
    })
    await publishSelection(
      ctx,
      {
        selection: [
          { collection: 'scene', key: 'home', revision: scene.revision + 1 },
        ],
        note: 'test',
        requestId: 'test:scene',
      },
      1,
    )
  })

  const outcome = await convex.mutation(internal.seed.updateSeedHome, {})

  expect(outcome).toMatchObject({ status: 'updated' })
  const written = 'translations' in outcome ? outcome.translations.written : []
  expect(written).toContain('scene/home faces.mobile.label de')
  const live = await convex.run((ctx) =>
    readPublishedSnapshot(ctx, { collection: 'scene', key: 'home' }),
  )
  const german =
    live?.collection === 'scene'
      ? live.content.find(({ locale }) => locale === 'de')
      : undefined
  expect(german?.faces.find(({ faceKey }) => faceKey === 'mobile')?.label).toBe(
    'Native Mobile',
  )
})
