/// <reference types="vite/client" />
import { convexTest } from 'convex-test'
import { expect, test } from 'vitest'

import { internal } from './_generated/api'
import type { MutationCtx } from './_generated/server'
import { readPublishedSnapshot } from './model/content/pointers'
import { publishSelection } from './model/content/releases'
import { saveNoteDraftEdit } from './model/notes/drafts'
import schema from './schema'
import { publishSeed } from './seed.fixture'
import { OLD_BODY } from './seed.old.fixture'

const modules = import.meta.glob('./**/*.ts')

const KEY = 'seed-review-agenti'

async function saveBody(ctx: MutationCtx, body: string) {
  return saveNoteDraftEdit(
    ctx,
    { key: KEY, localeEdit: { locale: 'it', content: { body } } },
    1,
  )
}

async function publishBody(ctx: MutationCtx, body: string) {
  const { revision } = await saveBody(ctx, body)
  await publishSelection(
    ctx,
    {
      selection: [{ collection: 'note', key: KEY, revision }],
      note: 'old',
      requestId: 'test:old-note',
    },
    1,
  )
}

async function readBody(ctx: MutationCtx) {
  const note = await readPublishedSnapshot(ctx, {
    collection: 'note',
    key: KEY,
  })
  return note?.collection === 'note'
    ? note.content.find(({ locale }) => locale === 'it')?.body
    : undefined
}

async function setUp(body: string) {
  const convex = convexTest(schema, modules)
  await publishSeed(convex)
  await convex.mutation(internal.seed.publishSeedNote, {})
  await convex.run((ctx) => publishBody(ctx, body))
  return convex
}

const update = (convex: Awaited<ReturnType<typeof setUp>>) =>
  convex.mutation(internal.seed.updateSeedPages, {})

test('brings the old seed note up to the mockup’s text, once', async () => {
  const convex = await setUp(OLD_BODY)

  expect(await update(convex)).toEqual({
    status: 'updated',
    translations: { written: [], skipped: [] },
  })
  const body = await convex.run(readBody)
  expect(body).toContain('## Perché leggere il diff')
  expect(body).toContain('{toc="Architettura" numbered="true"}')
  expect(body).toContain('toc="Il metodo"')
  expect(await update(convex)).toEqual({
    status: 'up-to-date',
    translations: { written: [], skipped: [] },
  })
})

test('leaves a note the owner rewrote', async () => {
  const convex = await setUp('Un testo mio.')

  expect(await update(convex)).toEqual({
    status: 'up-to-date',
    translations: { written: [], skipped: [] },
  })
  expect(await convex.run(readBody)).toBe('Un testo mio.')
})

test('stops while the note has unpublished changes', async () => {
  const convex = await setUp(OLD_BODY)
  await convex.run((ctx) => saveBody(ctx, 'Bozza in corso.'))

  expect(await update(convex)).toEqual({
    status: 'draft-pending',
    documents: [`note/${KEY}`],
  })
  expect(await convex.run(readBody)).toBe(OLD_BODY)
})
