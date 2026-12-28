/// <reference types="vite/client" />
import { convexTest } from 'convex-test'
import { expect, test } from 'vitest'

import { internal } from './_generated/api'
import type { MutationCtx } from './_generated/server'
import { type DraftEdit, saveDraftEdit } from './model/content/drafts'
import { readPublishedSnapshot } from './model/content/pointers'
import { publishSelection } from './model/content/releases'
import { saveNoteDraftEdit } from './model/notes/drafts'
import { SEED_NOTE } from './model/notes/seed'
import { SEED_MILESTONES } from './model/percorso/seed'
import { SEED_PROJECTS } from './model/projects/seed'
import schema from './schema'
import { publishSeed } from './seed.fixture'
import {
  forgetEarlierVersions,
  OLD_BODY,
  OLD_PAGE_EDITS,
} from './seed.old.fixture'

const modules = import.meta.glob('./**/*.ts')

const REFS = [
  { collection: 'profile' as const, key: 'main' },
  { collection: 'note' as const, key: SEED_NOTE.key },
  ...SEED_MILESTONES.map(({ key }) => ({
    collection: 'milestone' as const,
    key,
  })),
  ...SEED_PROJECTS.map(({ key }) => ({ collection: 'project' as const, key })),
]

const readPages = (ctx: MutationCtx) =>
  Promise.all(REFS.map((ref) => readPublishedSnapshot(ctx, ref)))

async function publishOldSeed(ctx: MutationCtx) {
  const selection = []
  for (const edit of OLD_PAGE_EDITS) {
    const { revision } = await saveDraftEdit(ctx, edit, 1)
    selection.push({ collection: edit.collection, key: edit.key, revision })
  }
  const { revision } = await saveNoteDraftEdit(
    ctx,
    {
      key: SEED_NOTE.key,
      localeEdit: { locale: 'it', content: { body: OLD_BODY } },
    },
    1,
  )
  selection.push({
    collection: 'note' as const,
    key: SEED_NOTE.key,
    revision,
  })
  await publishSelection(
    ctx,
    { selection, note: 'old', requestId: 'test:old-seed' },
    1,
  )
}

async function freshSeed() {
  const convex = convexTest(schema, modules)
  await publishSeed(convex)
  await convex.mutation(internal.seed.publishSeedNote, {})
  return convex
}

async function oldSeed() {
  const convex = await freshSeed()
  await convex.run(publishOldSeed)
  await convex.run(forgetEarlierVersions)
  return convex
}

test('an old seed updated reads as a fresh one, once', async () => {
  const [convex, fresh] = await Promise.all([oldSeed(), freshSeed()])

  const first = await convex.mutation(internal.seed.updateSeedPages, {})
  const second = await convex.mutation(internal.seed.updateSeedPages, {})

  expect([first.status, second.status]).toEqual(['updated', 'up-to-date'])
  expect(await convex.run(readPages)).toEqual(await fresh.run(readPages))
})

const PROFILE_DRAFT: DraftEdit = {
  collection: 'profile',
  key: 'main',
  localeEdit: { locale: 'it', content: { subtitle: 'Bozza in corso.' } },
}

test.each([
  {
    pending: 'note/seed-review-agenti',
    saveDraft: (ctx: MutationCtx) =>
      saveNoteDraftEdit(
        ctx,
        {
          key: SEED_NOTE.key,
          localeEdit: { locale: 'it', content: { summary: 'Bozza.' } },
        },
        2,
      ),
  },
  {
    pending: 'profile/main',
    saveDraft: (ctx: MutationCtx) => saveDraftEdit(ctx, PROFILE_DRAFT, 2),
  },
])(
  'writes nothing while $pending has a draft',
  async ({ pending, saveDraft }) => {
    const convex = await oldSeed()
    await convex.run(async (ctx) => {
      await saveDraft(ctx)
    })
    const before = await convex.run(readPages)

    const outcome = await convex.mutation(internal.seed.updateSeedPages, {})

    expect(outcome).toEqual({ status: 'draft-pending', documents: [pending] })
    expect(await convex.run(readPages)).toEqual(before)
  },
)
