import { describe, expect, test } from 'vitest'

import { api } from './_generated/api'
import {
  createOwnerBackend,
  requireFirst,
  type SignedInBackend,
} from './owner.fixture'

async function createTitledProject(backend: SignedInBackend, title: string) {
  await backend.mutation(api.projects.createProject, { key: 'bozza' })
  await backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'project',
      key: 'bozza',
      localeEdit: { locale: 'it', content: { title } },
    },
  })
}

async function listProjectTitles(backend: SignedInBackend) {
  const rows = await backend.query(api.projects.listProjects, {})
  return rows.map(({ key, title }) => `${key}:${title}`)
}

describe('trash', () => {
  test('a deleted project draft waits in the trash with its title', async () => {
    const backend = await createOwnerBackend()
    await createTitledProject(backend, 'Bozza di prova')

    await backend.mutation(api.projects.deleteProject, { key: 'bozza' })

    expect(await listProjectTitles(backend)).toEqual([])
    expect(await backend.query(api.trash.listTrash, {})).toEqual([
      expect.objectContaining({
        collection: 'project',
        key: 'bozza',
        title: 'Bozza di prova',
      }),
    ])
  })

  test('restoring brings the draft back whole, once, and nothing goes live', async () => {
    const backend = await createOwnerBackend()
    await createTitledProject(backend, 'Bozza di prova')
    await backend.mutation(api.projects.deleteProject, { key: 'bozza' })
    const { trashId } = requireFirst(
      await backend.query(api.trash.listTrash, {}),
    )

    expect(await backend.mutation(api.trash.restore, { trashId })).toEqual({
      kind: 'restored',
    })

    expect(await listProjectTitles(backend)).toEqual(['bozza:Bozza di prova'])
    expect(await backend.query(api.trash.listTrash, {})).toEqual([])
    expect(await backend.mutation(api.trash.restore, { trashId })).toEqual({
      kind: 'not-found',
    })
  })

  test('a key used again since keeps the new draft and leaves the old one in the trash', async () => {
    const backend = await createOwnerBackend()
    await createTitledProject(backend, 'Prima')
    await backend.mutation(api.projects.deleteProject, { key: 'bozza' })
    await createTitledProject(backend, 'Seconda')
    const { trashId } = requireFirst(
      await backend.query(api.trash.listTrash, {}),
    )

    expect(
      await backend.mutation(api.trash.restore, {
        trashId,
      }),
    ).toEqual({ kind: 'key-taken' })

    expect(await listProjectTitles(backend)).toEqual(['bozza:Seconda'])
    expect(await backend.query(api.trash.listTrash, {})).toHaveLength(1)
  })

  test('a note whose slug was taken since stays in the trash, with no copy made', async () => {
    const backend = await createOwnerBackend()
    for (const key of ['nota-prima', 'nota-seconda']) {
      await backend.mutation(api.notes.createNote, { key })
      await backend.mutation(api.notes.saveDraft, {
        key,
        fields: { slug: 'stesso-indirizzo' },
        localeEdit: { locale: 'it', content: { title: key } },
      })
      if (key === 'nota-prima') {
        await backend.mutation(api.notes.deleteNote, { key })
      }
    }
    const { trashId } = requireFirst(
      await backend.query(api.trash.listTrash, {}),
    )

    expect(await backend.mutation(api.trash.restore, { trashId })).toEqual({
      kind: 'slug-taken',
      slug: 'stesso-indirizzo',
    })

    expect(
      (await backend.query(api.notes.listNotes, {})).map(({ key }) => key),
    ).toEqual(['nota-seconda'])
    expect(await backend.query(api.trash.listTrash, {})).toHaveLength(1)
  })

  test('deleting for good empties the entry, every language with it', async () => {
    const backend = await createOwnerBackend()
    await createTitledProject(backend, 'Per sempre')
    await backend.mutation(api.projects.deleteProject, { key: 'bozza' })
    const { trashId } = requireFirst(
      await backend.query(api.trash.listTrash, {}),
    )

    expect(
      await backend.mutation(api.trash.deleteForever, { trashId }),
    ).toEqual({ kind: 'deleted' })
    expect(await backend.query(api.trash.listTrash, {})).toEqual([])
    expect(await backend.mutation(api.trash.restore, { trashId })).toEqual({
      kind: 'not-found',
    })
  })
})
