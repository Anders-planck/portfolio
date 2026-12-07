import { describe, expect, test } from 'vitest'

import { api, internal } from './_generated/api'
import type {
  ProjectContentFields,
  ProjectFields,
} from './model/content/project'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'

async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await backend.mutation(internal.seed.publishSeedContent, {})
  return backend
}

/** The text a reader sees, an unavailable figure left blank. */
const textOf = (
  segments: readonly { kind: string; text?: string }[] | null | undefined,
) => (segments ?? []).map((segment) => segment.text ?? '').join('')

async function readPage(backend: SignedInBackend, key: string) {
  const page = await backend.query(api.projects.getPublished, {
    key,
    locales: ['it'],
  })
  if (page.status !== 'ready') {
    throw new Error(`Expected a published project ${key}`)
  }
  return page
}

async function saveAndPublish(
  backend: SignedInBackend,
  key: string,
  edit: {
    fields?: Partial<ProjectFields>
    content?: Partial<ProjectContentFields>
  },
) {
  const { revision } = await backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'project',
      key,
      ...(edit.fields === undefined ? {} : { fields: edit.fields }),
      ...(edit.content === undefined
        ? {}
        : { localeEdit: { locale: 'it' as const, content: edit.content } }),
    },
  })
  return backend.mutation(api.content.publish, {
    selection: [{ collection: 'project', key, revision }],
    note: 'test',
    requestId: `test:${key}:${String(revision)}`,
  })
}

describe('seed projects', () => {
  test('the nine mockup projects are published in the mockup order', async () => {
    const backend = await createSeededBackend()

    const cards = await backend.query(api.projects.listPublished, {
      locales: ['it'],
    })

    expect(cards.map((card) => card.key)).toEqual([
      'madisoft',
      'sdk',
      'expo',
      'pizzeria',
      'leco',
      'parseur',
      'wortschatz',
      'bussola',
      'comanda',
    ])
  })

  test('Madisoft is reserved: method only, no product part of the AI section', async () => {
    const backend = await createSeededBackend()

    const page = await readPage(backend, 'madisoft')

    expect(page.isReserved).toBe(true)
    expect(page.aiProduct).toBeNull()
    expect(textOf(page.aiDev)).not.toBe('')
    expect(textOf(page.title)).toBe('Madisoft')
  })

  test('a figure with no verified reading is unavailable, never a guessed number', async () => {
    const backend = await createSeededBackend()

    const page = await readPage(backend, 'sdk')

    expect(page.stats[0]?.value).toEqual([
      { kind: 'unavailable', key: 'sdk-downloads' },
    ])
  })

  test('the project page knows its place and its neighbours, wrapping around', async () => {
    const backend = await createSeededBackend()

    const page = await readPage(backend, 'comanda')

    expect(page.position).toEqual({ index: 9, total: 9 })
    expect(page.next?.key).toBe('madisoft')
    expect(page.previous?.key).toBe('bussola')
  })

  test('an unknown project is missing', async () => {
    const backend = await createSeededBackend()

    expect(
      await backend.query(api.projects.getPublished, {
        key: 'nope',
        locales: ['it'],
      }),
    ).toEqual({ status: 'missing' })
  })

  test('the owner picks among the projects in project order, with their colours', async () => {
    const backend = await createSeededBackend()

    const choices = await backend.query(api.projects.listChoices, {})

    expect(choices.slice(0, 2)).toEqual([
      { key: 'madisoft', title: 'Madisoft', colorToken: 'surface' },
      { key: 'sdk', title: 'SDK e-receipts', colorToken: 'blue' },
    ])
    expect(choices).toHaveLength(9)
  })
})

describe('publishing a project', () => {
  test('a hidden project leaves the gallery and its page once published', async () => {
    const backend = await createSeededBackend()

    const outcome = await saveAndPublish(backend, 'parseur', {
      fields: { isHidden: true },
    })

    expect(outcome.status).toBe('published')
    const cards = await backend.query(api.projects.listPublished, {
      locales: ['it'],
    })
    expect(cards.map((card) => card.key)).not.toContain('parseur')
    expect(
      await backend.query(api.projects.getPublished, {
        key: 'parseur',
        locales: ['it'],
      }),
    ).toEqual({ status: 'missing' })
  })

  test('a free number in the copy blocks the publish', async () => {
    const backend = await createSeededBackend()

    const outcome = await saveAndPublish(backend, 'sdk', {
      content: { subtitle: 'Un SDK con 8489 download' },
    })

    expect(outcome.status).toBe('blocked')
  })

  test('an address that cannot be followed blocks the publish', async () => {
    const backend = await createSeededBackend()

    const outcome = await saveAndPublish(backend, 'sdk', {
      fields: {
        links: { repo: 'javascript:alert(1)', npm: '', live: '' },
      },
    })

    expect(outcome.status).toBe('blocked')
  })

  test('an edit saved with a list over the limit saves nothing', async () => {
    const backend = await createSeededBackend()

    await expect(
      saveAndPublish(backend, 'sdk', {
        content: {
          limits: Array.from(
            { length: 9 },
            (_, position) => `L${String(position)}`,
          ),
        },
      }),
    ).rejects.toThrow()
  })
})

describe('managing the set of projects (owner)', () => {
  test('lists every draft in order with where it stands', async () => {
    const backend = await createSeededBackend()
    await saveAndPublish(backend, 'sdk', { content: { line: 'Cambiata' } })
    const { revision } = await backend.mutation(api.content.saveDraft, {
      edit: {
        collection: 'project',
        key: 'sdk',
        localeEdit: { locale: 'it', content: { line: 'Ancora' } },
      },
    })

    const rows = await backend.query(api.projects.listProjects, {})

    expect(rows).toHaveLength(9)
    expect(rows[0]).toMatchObject({
      key: 'madisoft',
      visibility: 'reserved',
      publication: 'published',
    })
    expect(rows[1]).toMatchObject({
      key: 'sdk',
      publication: 'changed',
      revision,
    })
  })

  test('creating a project is idempotent and puts it last', async () => {
    const backend = await createSeededBackend()

    await backend.mutation(api.projects.createProject, { key: 'nuovo' })
    await backend.mutation(api.projects.createProject, { key: 'nuovo' })

    const rows = await backend.query(api.projects.listProjects, {})
    expect(rows.filter((row) => row.key === 'nuovo')).toHaveLength(1)
    expect(rows.at(-1)).toMatchObject({ key: 'nuovo', publication: 'draft' })
  })

  test('a key that is not an address is refused', async () => {
    const backend = await createSeededBackend()

    await expect(
      backend.mutation(api.projects.createProject, { key: 'Not An Address' }),
    ).rejects.toThrow()
  })

  test('reordering moves only the projects that change place', async () => {
    const backend = await createSeededBackend()
    const before = await backend.query(api.projects.listProjects, {})
    const keys = before.map((row) => row.key)
    const [first, second, ...rest] = keys

    await backend.mutation(api.projects.reorderProjects, {
      keys: [second, first, ...rest].filter((key) => key !== undefined),
    })

    const after = await backend.query(api.projects.listProjects, {})
    expect(after.slice(0, 2).map((row) => row.key)).toEqual([second, first])
    expect(after[2]?.revision).toBe(before[2]?.revision)
    expect(after[0]?.revision).toBe((before[1]?.revision ?? 0) + 1)
  })

  test('a reorder that misses a project is refused', async () => {
    const backend = await createSeededBackend()

    await expect(
      backend.mutation(api.projects.reorderProjects, { keys: ['sdk'] }),
    ).rejects.toThrow()
  })

  test('a live shown project cannot be deleted; hidden and published it can', async () => {
    const backend = await createSeededBackend()

    expect(
      await backend.mutation(api.projects.deleteProject, { key: 'comanda' }),
    ).toEqual({ kind: 'live' })

    await saveAndPublish(backend, 'comanda', { fields: { isHidden: true } })
    expect(
      await backend.mutation(api.projects.deleteProject, { key: 'comanda' }),
    ).toEqual({ kind: 'deleted' })
    expect(
      await backend.mutation(api.projects.deleteProject, { key: 'comanda' }),
    ).toEqual({ kind: 'not-found' })
  })

  test('a draft that was never published is deleted at once', async () => {
    const backend = await createSeededBackend()
    await backend.mutation(api.projects.createProject, { key: 'bozza' })

    expect(
      await backend.mutation(api.projects.deleteProject, { key: 'bozza' }),
    ).toEqual({ kind: 'deleted' })
  })

  test('only the owner manages projects', async () => {
    const backend = await createSeededBackend()
    const stranger = backend.withIdentity({})

    await expect(
      stranger.query(api.projects.listProjects, {}),
    ).rejects.toThrow()
    await expect(
      stranger.mutation(api.projects.createProject, { key: 'abuso' }),
    ).rejects.toThrow()
  })
})
