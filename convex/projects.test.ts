import { describe, expect, test } from 'vitest'

import { api } from './_generated/api'
import type {
  ProjectContentFields,
  ProjectFields,
} from './model/content/project'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'
import { publishSeed } from './seed.fixture'

async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await publishSeed(backend)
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

  test('a figure is the verified reading of its source', async () => {
    const backend = await createSeededBackend()

    const page = await readPage(backend, 'sdk')

    expect(page.stats[0]?.value).toEqual([
      {
        kind: 'metric',
        key: 'sdk-downloads',
        text: '8.489',
        verifiedAt: Date.UTC(2026, 10, 23),
      },
    ])
  })

  test('the project page knows its place and its neighbours, wrapping around', async () => {
    const backend = await createSeededBackend()

    const page = await readPage(backend, 'comanda')

    expect(page.position).toEqual({ index: 9, total: 9 })
    expect(page.next?.key).toBe('madisoft')
    expect(page.previous?.key).toBe('bussola')
  })

  test('the AI share counts metrics that no sentence names', async () => {
    const backend = await createSeededBackend()
    await saveAndPublish(backend, 'comanda', {
      content: { aiDev: 'Scritto con un agente.' },
    })

    expect((await readPage(backend, 'comanda')).aiShare).toMatchObject({
      count: '33',
      total: '33',
    })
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
      {
        key: 'madisoft',
        title: 'Madisoft',
        colorToken: 'surface',
        year: expect.any(Number) as number,
      },
      {
        key: 'sdk',
        title: 'SDK e-receipts',
        colorToken: 'blue',
        year: expect.any(Number) as number,
      },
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

  test('a new project nobody wrote yet is blocked: it has no Italian title', async () => {
    const backend = await createSeededBackend()
    await backend.mutation(api.projects.createProject, { key: 'nuovo' })
    const rows = await backend.query(api.projects.listProjects, {})
    const revision = rows.find((row) => row.key === 'nuovo')?.revision ?? 0

    const outcome = await backend.mutation(api.content.publish, {
      selection: [{ collection: 'project', key: 'nuovo', revision }],
      note: 'test',
      requestId: 'test:nuovo',
    })

    expect(outcome).toMatchObject({
      status: 'blocked',
      findings: [{ rule: 'project-title', field: 'title', locale: 'it' }],
    })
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

  test('moving a project swaps it with its neighbour and saves only those two', async () => {
    const backend = await createSeededBackend()
    const before = await backend.query(api.projects.listProjects, {})
    const [first, second, third] = before

    expect(
      await backend.mutation(api.projects.moveProject, {
        key: second?.key ?? '',
        direction: 'up',
      }),
    ).toEqual({ kind: 'moved' })

    const after = await backend.query(api.projects.listProjects, {})
    expect(after.slice(0, 3).map((row) => row.key)).toEqual([
      second?.key,
      first?.key,
      third?.key,
    ])
    expect(after[2]?.revision).toBe(third?.revision)
    expect(after[0]?.revision).toBe((second?.revision ?? 0) + 1)
  })

  test('two moves that arrive one after the other each act on the order as it is then', async () => {
    const backend = await createSeededBackend()
    const keys = (await backend.query(api.projects.listProjects, {})).map(
      (row) => row.key,
    )
    const [first, second, third] = keys

    await backend.mutation(api.projects.moveProject, {
      key: first ?? '',
      direction: 'down',
    })
    await backend.mutation(api.projects.moveProject, {
      key: third ?? '',
      direction: 'up',
    })

    const after = await backend.query(api.projects.listProjects, {})
    expect(after.slice(0, 3).map((row) => row.key)).toEqual([
      second,
      third,
      first,
    ])
  })

  test('a move past either end changes nothing, and an unknown project is not found', async () => {
    const backend = await createSeededBackend()
    const [first] = await backend.query(api.projects.listProjects, {})

    expect(
      await backend.mutation(api.projects.moveProject, {
        key: first?.key ?? '',
        direction: 'up',
      }),
    ).toEqual({ kind: 'at-edge' })
    expect(
      await backend.mutation(api.projects.moveProject, {
        key: 'nope',
        direction: 'up',
      }),
    ).toEqual({ kind: 'not-found' })
    expect((await backend.query(api.projects.listProjects, {}))[0]?.key).toBe(
      first?.key,
    )
  })
})

describe('deleting a project (owner)', () => {
  test('a published project stays on Lavori until a publish takes it off, then comes back from the trash as a draft', async () => {
    const backend = await createSeededBackend()
    const keysOf = async () =>
      (
        await backend.query(api.projects.listPublished, { locales: ['it'] })
      ).map(({ key }) => key)

    expect(
      await backend.mutation(api.projects.deleteProject, { key: 'comanda' }),
    ).toEqual({ kind: 'deleted' })

    expect(await keysOf()).toContain('comanda')
    const listed = await backend.query(api.projects.listProjects, {})
    expect(listed.map(({ key }) => key)).not.toContain('comanda')
    const { documents } = await backend.query(
      api.publishing.getPendingChanges,
      {},
    )
    expect(documents).toContainEqual(
      expect.objectContaining({
        collection: 'project',
        key: 'comanda',
        change: 'removal',
      }),
    )
    await backend.mutation(api.content.publish, {
      selection: [{ collection: 'project', key: 'comanda', revision: -1 }],
      note: '',
      requestId: crypto.randomUUID(),
    })
    expect(await keysOf()).not.toContain('comanda')

    const [entry] = await backend.query(api.trash.listTrash, {})
    if (entry === undefined) {
      throw new Error('Nothing in the trash')
    }
    await backend.mutation(api.trash.restore, { trashId: entry.trashId })
    const restored = await backend.query(api.projects.listProjects, {})
    expect(restored.map(({ key }) => key)).toContain('comanda')
    expect(
      await backend.mutation(api.projects.deleteProject, { key: 'nope' }),
    ).toEqual({ kind: 'not-found' })
  })

  test('a deleted project leaves the release scheduled for it', async () => {
    const backend = await createSeededBackend()
    const { revision } = await backend.mutation(api.content.saveDraft, {
      edit: {
        collection: 'project',
        key: 'comanda',
        localeEdit: { locale: 'it', content: { subtitle: 'Più tardi.' } },
      },
    })
    const outcome = await backend.mutation(api.content.publish, {
      selection: [{ collection: 'project', key: 'comanda', revision }],
      note: '',
      requestId: crypto.randomUUID(),
      scheduledAt: Date.now() + 24 * 60 * 60 * 1000,
    })
    expect(outcome.status).toBe('scheduled')
    const scheduled = async () =>
      (await backend.query(api.publishing.listReleases, {})).filter(
        ({ status }) => status === 'scheduled',
      )
    expect(await scheduled()).toHaveLength(1)

    await backend.mutation(api.projects.deleteProject, { key: 'comanda' })

    expect(await scheduled()).toEqual([])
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

/** What ticket 08 stored of a project, before the new fields existed. */
const OLD_FIELDS = {
  order: 1,
  kind: 'work',
  visibility: 'public',
  colorToken: 'blue',
} as const
const OLD_COPY = { locale: 'it', title: 'Vecchio', line: 'Una riga' } as const

async function forgetProject(backend: SignedInBackend, key: string) {
  await backend.run(async (ctx) => {
    const draft = await ctx.db
      .query('projects')
      .withIndex('by_key', (query) => query.eq('key', key))
      .unique()
    const pointer = await ctx.db
      .query('publishedPointers')
      .withIndex('by_collection_and_key', (query) =>
        query.eq('collection', 'project').eq('key', key),
      )
      .unique()
    if (draft !== null) {
      await ctx.db.delete(draft._id)
    }
    if (pointer !== null) {
      await ctx.db.delete(pointer._id)
    }
  })
}

describe('projects stored before ticket 09', () => {
  test('an old draft row and an old live version still open, list and render with defaults', async () => {
    const backend = await createSeededBackend()
    await backend.run(async (ctx) => {
      const draft = await ctx.db
        .query('projects')
        .withIndex('by_key', (query) => query.eq('key', 'sdk'))
        .unique()
      const pointer = await ctx.db
        .query('publishedPointers')
        .withIndex('by_collection_and_key', (query) =>
          query.eq('collection', 'project').eq('key', 'sdk'),
        )
        .unique()
      if (draft === null || pointer === null) {
        throw new Error('The seed projects are missing')
      }
      await ctx.db.replace(draft._id, {
        key: 'sdk',
        ...OLD_FIELDS,
        content: [OLD_COPY],
        revision: draft.revision,
        updatedAt: draft.updatedAt,
      })
      const version = await ctx.db.get(pointer.versionId)
      await ctx.db.replace(pointer.versionId, {
        collection: 'project',
        key: 'sdk',
        snapshot: {
          collection: 'project',
          key: 'sdk',
          fields: OLD_FIELDS,
          content: [OLD_COPY],
        },
        createdAt: version?.createdAt ?? 0,
      })
    })

    const page = await readPage(backend, 'sdk')
    const rows = await backend.query(api.projects.listProjects, {})
    const draft = await backend.query(api.content.getEditableDraft, {
      collection: 'project',
      key: 'sdk',
      locale: 'it',
    })

    expect(textOf(page.title)).toBe('Vecchio')
    expect(page.stage).toBe('development')
    expect(page.links).toEqual({ repo: null, npm: null, live: null })
    expect(rows.find((row) => row.key === 'sdk')).toMatchObject({
      title: 'Vecchio',
      isHidden: false,
    })
    expect(draft.collection).toBe('project')
    expect(draft).toMatchObject({
      fields: { stage: 'development', isHidden: false },
      content: { title: 'Vecchio', problem: '', limits: [] },
    })
  })
})

describe('seeding the projects', () => {
  test('a deployment that already holds some seed projects gets the missing ones', async () => {
    const backend = await createSeededBackend()
    await forgetProject(backend, 'pizzeria')
    await forgetProject(backend, 'comanda')
    const list = () =>
      backend.query(api.projects.listPublished, { locales: ['it'] })
    expect(await list()).toHaveLength(7)

    await publishSeed(backend)

    const keys = (await list()).map((card) => card.key)
    expect(keys).toHaveLength(9)
    expect(keys).toEqual(expect.arrayContaining(['pizzeria', 'comanda']))
  })
})

async function saveNoteLinking(
  backend: SignedInBackend,
  key: string,
  linkedProjectKeys: string[],
) {
  await backend.mutation(api.notes.createNote, { key })
  return backend.mutation(api.notes.saveDraft, {
    key,
    fields: { slug: key, topic: 'ai', linkedProjectKeys },
    localeEdit: {
      locale: 'it',
      content: { title: 'Nota', summary: 'Sintesi.', body: 'Testo.' },
    },
  })
}

describe('notes and the projects they link', () => {
  test('a project a note links cannot be deleted, until the note lets it go', async () => {
    const backend = await createSeededBackend()
    await backend.mutation(api.projects.createProject, { key: 'bozza' })
    await saveNoteLinking(backend, 'nota-uno', ['bozza'])

    expect(
      await backend.mutation(api.projects.deleteProject, { key: 'bozza' }),
    ).toEqual({ kind: 'linked' })

    await backend.mutation(api.notes.saveDraft, {
      key: 'nota-uno',
      fields: { linkedProjectKeys: [] },
    })
    expect(
      await backend.mutation(api.projects.deleteProject, { key: 'bozza' }),
    ).toEqual({ kind: 'deleted' })
  })

  test('a note publishes only if the projects it links are live and shown', async () => {
    const backend = await createSeededBackend()
    await backend.mutation(api.projects.createProject, { key: 'bozza' })
    await saveAndPublish(backend, 'comanda', { fields: { isHidden: true } })
    const publishNote = async (key: string, linked: string[]) => {
      const { revision } = await saveNoteLinking(backend, key, linked)
      return backend.mutation(api.content.publish, {
        selection: [{ collection: 'note', key, revision }],
        note: 'test',
        requestId: `test:${key}`,
      })
    }

    expect((await publishNote('nota-sdk', ['sdk'])).status).toBe('published')
    for (const [key, linked] of [
      ['nota-bozza', 'bozza'],
      ['nota-nascosto', 'comanda'],
      ['nota-niente', 'non-esiste'],
    ] as const) {
      const outcome = await publishNote(key, [linked])
      const blockingRules =
        outcome.status === 'blocked'
          ? outcome.findings
              .filter((finding) => finding.severity === 'block')
              .map((finding) => finding.rule)
          : []
      expect(blockingRules).toEqual(['note-linked-project'])
    }
  })
})

test('a row carries what the preview of its slab shows', async () => {
  const backend = await createSeededBackend()

  const [first] = await backend.query(api.projects.listProjects, {})

  expect(first).toMatchObject({
    colorToken: expect.any(String) as string,
    startedOn: { year: 2026, month: 3 },
    endedOn: null,
  })
  expect(JSON.stringify(first?.proof)).toContain(' PR')
})

test('the CMS previews the AI share as the page writes it', async () => {
  const backend = await createOwnerBackend()
  await backend.run(async (ctx) => {
    const metricId = await ctx.db.insert('metrics', {
      key: 'commits',
      label: 'Commit',
      format: 'count-of-total',
      source: { kind: 'manual' },
      lastAttempt: null,
      createdAt: 0,
    })
    await ctx.db.insert('metricReadings', {
      metricId,
      value: 1000,
      total: 1234,
      verifiedAt: 0,
      evidence: 'contati a mano',
      recordedAt: 0,
    })
  })

  expect(
    await backend.query(api.projects.previewAiShare, {
      countMetricKey: 'commits',
      totalMetricKey: 'commits',
    }),
  ).toEqual({ count: '1.000', total: '1.234', ratio: 1000 / 1234 })
})
