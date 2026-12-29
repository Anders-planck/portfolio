import { afterEach, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import { createOwnerBackend } from './owner.fixture'

afterEach(() => {
  vi.useRealTimers()
})

const KEY = 'note-conflict'

test('a summary changed in another tab is not overwritten; the rest of the edit saves', async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 22, 14, 30) })
  const backend = await createOwnerBackend()
  await backend.mutation(api.notes.createNote, { key: KEY })
  await backend.mutation(api.notes.saveDraft, {
    key: KEY,
    localeEdit: { locale: 'it', content: { summary: 'Prima' } },
  })
  vi.setSystemTime(new Date(2026, 11, 22, 14, 35))
  // The other tab, which saw «Prima» too.
  await backend.mutation(api.notes.saveDraft, {
    key: KEY,
    localeEdit: {
      locale: 'it',
      content: { summary: 'Dell’altra scheda' },
      seen: { summary: 'Prima' },
    },
  })

  const saved = await backend.mutation(api.notes.saveDraft, {
    key: KEY,
    localeEdit: {
      locale: 'it',
      content: { summary: 'Mia', title: 'Titolo mio' },
      seen: { summary: 'Prima', title: '' },
    },
  })

  expect(saved.conflicts).toEqual([
    {
      field: 'summary',
      text: 'Dell’altra scheda',
      changedAt: new Date(2026, 11, 22, 14, 35).getTime(),
    },
  ])
  const note = await backend.query(api.notes.getEditableNote, {
    key: KEY,
    locale: 'it',
  })
  expect(note?.content).toMatchObject({
    summary: 'Dell’altra scheda',
    title: 'Titolo mio',
  })
})

test('a text saved over the value the tab saw has no conflict', async () => {
  const backend = await createOwnerBackend()
  await backend.mutation(api.notes.createNote, { key: KEY })

  const saved = await backend.mutation(api.notes.saveDraft, {
    key: KEY,
    localeEdit: {
      locale: 'it',
      content: { summary: 'Mia' },
      seen: { summary: '' },
    },
  })

  expect(saved.conflicts).toEqual([])
})

test('the same save sent twice, its answer lost, has no conflict', async () => {
  const backend = await createOwnerBackend()
  await backend.mutation(api.notes.createNote, { key: KEY })
  const save = {
    key: KEY,
    localeEdit: {
      locale: 'it' as const,
      content: { summary: 'Mia' },
      seen: { summary: '' },
    },
  }
  await backend.mutation(api.notes.saveDraft, save)

  const resent = await backend.mutation(api.notes.saveDraft, save)

  expect(resent.conflicts).toEqual([])
})
