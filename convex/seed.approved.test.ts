import { expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import type * as reviewTable from './model/seed/reviewtable'
import { createOwnerBackend } from './owner.fixture'
import { publishSeed } from './seed.fixture'

const SDK = { collection: 'project' as const, key: 'sdk' }
const CHANGED = 'A subtitle nobody approved.'

// A seed text changed and the review table regenerated with it (`vitest -u`).
vi.mock('./model/seed/reviewtable', async (original) => {
  const table = await original<typeof reviewTable>()
  return {
    ...table,
    readSeedReviewRows: (path: string) =>
      table
        .readSeedReviewRows(path)
        .map((row) =>
          path === 'project/sdk' && row.field === 'subtitle'
            ? { ...row, en: CHANGED }
            : row,
        ),
  }
})

test('a text the table has but the owner never approved stays to review, listed', async () => {
  const backend = await createOwnerBackend()
  await publishSeed(backend)
  await backend.mutation(internal.seed.publishSeedNote, {})
  await backend.run(async (ctx) => {
    const marks = await ctx.db.query('translationMarks').take(2000)
    await Promise.all(marks.map(({ _id }) => ctx.db.delete(_id)))
  })
  const document = await backend.query(api.translations.getDocument, {
    document: SDK,
    locale: 'en',
  })
  if (document.status !== 'ready') {
    throw new Error('The seed has the SDK project')
  }
  await backend.mutation(api.translations.saveText, {
    document: SDK,
    locale: 'en',
    field: 'subtitle',
    text: CHANGED,
    revision: document.revision,
  })

  const outcome = await backend.mutation(
    internal.seed.markSeedTranslationsReviewed,
    {},
  )

  expect(outcome).toEqual({ marked: 923, left: ['project/sdk subtitle en'] })
})
