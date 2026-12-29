import { expect, test } from 'vitest'

import { api } from './_generated/api'
import { createOwnerBackend } from './owner.fixture'

/**
 * The blocks a note opens with, as its editor counts them. A note never
 * written lacks its Italian title, its summary and its slug: three blocks.
 * The body counts for none. A title brings the slug the editor derives from
 * it (decisioni 4f), so it takes two blocks away; the summary, the last.
 */
test.each([
  { copy: {}, blocks: ['note-slug', 'note-summary', 'note-title'] },
  {
    copy: { body: 'Testo della nota.' },
    blocks: ['note-slug', 'note-summary', 'note-title'],
  },
  { copy: { title: 'Una nota' }, blocks: ['note-summary'] },
  { copy: { title: 'Una nota', summary: 'Una sintesi.' }, blocks: [] },
])('a new note with $copy has the blocks $blocks', async ({ copy, blocks }) => {
  const backend = await createOwnerBackend()
  await backend.mutation(api.notes.createNote, { key: 'nota-nuova' })
  await backend.mutation(api.notes.saveDraft, {
    key: 'nota-nuova',
    ...('title' in copy && { fields: { slug: 'una-nota' } }),
    localeEdit: { locale: 'it', content: copy },
  })

  const note = await backend.query(api.notes.getEditableNote, {
    key: 'nota-nuova',
    locale: 'it',
  })

  expect(
    (note?.findings ?? [])
      .filter(({ severity }) => severity === 'block')
      .map(({ rule }) => rule)
      .sort(),
  ).toEqual(blocks)
})
