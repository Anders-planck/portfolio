import { describe, expect, test } from 'vitest'

import { api, internal } from './_generated/api'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'

/**
 * A project's or note's address in a language lives in its own copy
 * (`seoSlug`, resolution 19) and nowhere else: these tests drive the editor's
 * saves and publish, the public reads, and the move of the addresses that
 * the site settings held before.
 */

async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await backend.mutation(internal.seed.publishSeedContent, {})
  return backend
}

async function saveProjectSlug(
  backend: SignedInBackend,
  key: string,
  locale: 'it' | 'en',
  seoSlug: string,
) {
  return backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'project',
      key,
      localeEdit: {
        locale,
        content: {
          title: `Title ${key}`,
          aiProduct: 'AI in the product.',
          aiDev: 'AI to build it.',
          seoSlug,
        },
      },
    },
  })
}

/** A note with an Italian copy and an English one holding `seoSlug`. */
async function writeNote(
  backend: SignedInBackend,
  { key, slug, seoSlug }: { key: string; slug: string; seoSlug: string },
) {
  await backend.mutation(api.notes.createNote, { key })
  const copy = { summary: 's', body: 'Text.' }
  await backend.mutation(api.notes.saveDraft, {
    key,
    fields: { slug, topic: 'ai' },
    localeEdit: { locale: 'it', content: { title: 'Titolo', ...copy } },
  })
  return backend.mutation(api.notes.saveDraft, {
    key,
    localeEdit: { locale: 'en', content: { title: 'Title', ...copy, seoSlug } },
  })
}

function publishDocuments(
  backend: SignedInBackend,
  selection: {
    collection: 'project' | 'note'
    key: string
    revision: number
  }[],
) {
  return backend.mutation(api.content.publish, {
    selection,
    note: '',
    requestId: crypto.randomUUID(),
  })
}

/** The rules that stop a publish of `selection`, each once per finding. */
async function listBlockingRules(
  backend: SignedInBackend,
  selection: Parameters<typeof publishDocuments>[1],
) {
  const outcome = await publishDocuments(backend, selection)
  if (outcome.status !== 'blocked') {
    throw new Error(`Expected a blocked publish, got ${outcome.status}`)
  }
  return outcome.findings
    .filter(({ severity }) => severity === 'block')
    .map(({ rule }) => rule)
}

function readServedSlugs(backend: SignedInBackend) {
  return backend
    .query(api.siteSettings.getPublished, { locales: ['it'] })
    .then(({ slugs }) => slugs)
}

describe('addresses a document had before', () => {
  test('an address a project had before is served as retired, not dropped', async () => {
    const backend = await createSeededBackend()
    for (const seoSlug of ['compass', 'kompass']) {
      const { revision } = await saveProjectSlug(
        backend,
        'bussola',
        'en',
        seoSlug,
      )
      await publishDocuments(backend, [
        { collection: 'project', key: 'bussola', revision },
      ])
    }

    const served = await backend.query(api.siteSettings.getPublished, {
      locales: ['en'],
    })
    expect(served.slugs).toEqual([
      { kind: 'project', key: 'bussola', locale: 'en', slug: 'kompass' },
    ])
    expect(served.retiredSlugs).toEqual([
      { kind: 'project', key: 'bussola', locale: 'en', slug: 'compass' },
    ])
  })
})

describe('addresses per language', () => {
  test('a project is served at the slug its copy holds, and the sitemap follows', async () => {
    const backend = await createSeededBackend()
    expect(await readServedSlugs(backend)).toEqual([])

    const { revision } = await saveProjectSlug(
      backend,
      'bussola',
      'en',
      'compass',
    )
    const outcome = await publishDocuments(backend, [
      { collection: 'project', key: 'bussola', revision },
    ])
    expect(outcome.status).toBe('published')

    const expected = [
      { kind: 'project', key: 'bussola', locale: 'en', slug: 'compass' },
    ]
    expect(await readServedSlugs(backend)).toEqual(expected)
    expect((await backend.query(api.sitemap.getEntries, {})).slugs).toEqual(
      expected,
    )
  })

  test('a note is served at the slug its copy holds', async () => {
    const backend = await createOwnerBackend()
    const { revision } = await writeNote(backend, {
      key: 'note-one-key',
      slug: 'primo',
      seoSlug: 'first',
    })
    await publishDocuments(backend, [
      { collection: 'note', key: 'note-one-key', revision },
    ])
    expect(await readServedSlugs(backend)).toEqual([
      { kind: 'note', key: 'primo', locale: 'en', slug: 'first' },
    ])
  })

  test("a malformed slug, a repeated one and another document's address block the publish", async () => {
    const backend = await createSeededBackend()
    const malformed = await saveProjectSlug(
      backend,
      'bussola',
      'en',
      'Not A Slug',
    )
    expect(
      await listBlockingRules(backend, [
        { collection: 'project', key: 'bussola', revision: malformed.revision },
      ]),
    ).toEqual(['slug-address'])

    const first = await saveProjectSlug(backend, 'bussola', 'en', 'shared')
    const second = await saveProjectSlug(backend, 'comanda', 'en', 'shared')
    expect(
      await listBlockingRules(backend, [
        { collection: 'project', key: 'bussola', revision: first.revision },
        { collection: 'project', key: 'comanda', revision: second.revision },
      ]),
    ).toEqual(['slug-duplicate', 'slug-duplicate'])
    expect(await readServedSlugs(backend)).toEqual([])

    const takesKey = await saveProjectSlug(backend, 'comanda', 'en', 'bussola')
    expect(
      await listBlockingRules(backend, [
        { collection: 'project', key: 'comanda', revision: takesKey.revision },
      ]),
    ).toEqual(['slug-taken'])
  })

  test('a project and a note may use the same slug', async () => {
    const backend = await createSeededBackend()
    const note = await writeNote(backend, {
      key: 'note-same-key',
      slug: 'secondo',
      seoSlug: 'same',
    })
    const project = await saveProjectSlug(backend, 'bussola', 'en', 'same')
    const outcome = await publishDocuments(backend, [
      { collection: 'note', key: 'note-same-key', revision: note.revision },
      { collection: 'project', key: 'bussola', revision: project.revision },
    ])
    expect(outcome.status).toBe('published')
    expect(await readServedSlugs(backend)).toHaveLength(2)
  })
})

describe('rows written before per-language slugs', () => {
  test('a project and a note without seoSlug open with an empty one and take an edit', async () => {
    const backend = await createSeededBackend()
    await backend.run(async (ctx) => {
      await ctx.db.insert('projects', {
        key: 'vecchio',
        order: 99,
        kind: 'personal',
        visibility: 'public',
        colorToken: 'surface',
        content: [{ locale: 'it', title: 'Vecchio', line: 'Una riga' }],
        revision: 1,
        updatedAt: 0,
      })
    })
    expect(
      await backend.query(api.content.getEditableDraft, {
        collection: 'project',
        key: 'vecchio',
        locale: 'it',
      }),
    ).toMatchObject({ content: { title: 'Vecchio', seoSlug: '' } })

    const { revision } = await saveProjectSlug(
      backend,
      'vecchio',
      'it',
      'old-one',
    )
    expect(revision).toBe(2)
  })

  test('site settings that still hold localizedSlugs load and serve none', async () => {
    const backend = await createSeededBackend()
    await backend.run(async (ctx) => {
      await ctx.db.insert('siteSettings', {
        key: 'site',
        menu: [
          { section: 'projects', isVisible: true },
          { section: 'notes', isVisible: true },
          { section: 'careerPath', isVisible: true },
        ],
        isCvButtonVisible: true,
        locales: { en: true, fr: true, de: true },
        redirects: [],
        localizedSlugs: [
          { kind: 'project', key: 'bussola', locale: 'en', slug: 'compass' },
        ],
        content: [],
        revision: 1,
        updatedAt: 0,
      })
    })
    const draft = await backend.query(api.content.getEditableDraft, {
      collection: 'siteSettings',
      key: 'site',
      locale: 'it',
    })
    expect(draft).toMatchObject({ collection: 'siteSettings' })
    expect(JSON.stringify(draft)).not.toContain('localizedSlugs')
    expect(await readServedSlugs(backend)).toEqual([])
  })
})

/** The settings of the first design: one address in the draft, another live. */
async function createOldSettingsBackend() {
  const backend = await createSeededBackend()
  // The published settings of the first design: one address, live.
  const { revision } = await backend.mutation(api.content.saveDraft, {
    edit: { collection: 'siteSettings', key: 'site', fields: {} },
  })
  await backend.mutation(api.content.publish, {
    selection: [{ collection: 'siteSettings', key: 'site', revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
  // The English copy of the project exists in both its draft and live version.
  const english = await saveProjectSlug(backend, 'bussola', 'en', '')
  await publishDocuments(backend, [
    { collection: 'project', key: 'bussola', revision: english.revision },
  ])
  await backend.run(async (ctx) => {
    const draft = await ctx.db
      .query('siteSettings')
      .withIndex('by_key', (query) => query.eq('key', 'site'))
      .unique()
    const pointer = await ctx.db
      .query('publishedPointers')
      .withIndex('by_collection_and_key', (query) =>
        query.eq('collection', 'siteSettings').eq('key', 'site'),
      )
      .unique()
    const version =
      pointer === null ? null : await ctx.db.get(pointer.versionId)
    if (draft === null || version?.snapshot.collection !== 'siteSettings') {
      throw new Error('Expected site settings, draft and live')
    }
    await ctx.db.patch(draft._id, {
      localizedSlugs: [
        {
          kind: 'project',
          key: 'bussola',
          locale: 'en',
          slug: 'draft-compass',
        },
        { kind: 'project', key: 'comanda', locale: 'en', slug: 'no-copy' },
      ],
    })
    await ctx.db.patch(version._id, {
      snapshot: {
        ...version.snapshot,
        fields: {
          ...version.snapshot.fields,
          localizedSlugs: [
            {
              kind: 'project',
              key: 'bussola',
              locale: 'en',
              slug: 'compass',
            },
          ],
        },
      },
    })
  })
  return backend
}

describe('moving the addresses out of the site settings', () => {
  test('the draft slug goes into the draft copy, the live one into the live version', async () => {
    const backend = await createOldSettingsBackend()
    const outcome = await backend.mutation(
      internal.siteSettings.moveSlugsIntoDocuments,
      {},
    )
    expect(outcome.moved).toBe(2)

    expect(await readServedSlugs(backend)).toEqual([
      { kind: 'project', key: 'bussola', locale: 'en', slug: 'compass' },
    ])
    expect(
      await backend.query(api.content.getEditableDraft, {
        collection: 'project',
        key: 'bussola',
        locale: 'en',
      }),
    ).toMatchObject({ content: { seoSlug: 'draft-compass' } })
  })

  test('the settings no longer hold the addresses and a second run changes nothing', async () => {
    const backend = await createOldSettingsBackend()
    await backend.mutation(internal.siteSettings.moveSlugsIntoDocuments, {})
    await backend.run(async (ctx) => {
      const draft = await ctx.db
        .query('siteSettings')
        .withIndex('by_key', (query) => query.eq('key', 'site'))
        .unique()
      expect(draft).not.toHaveProperty('localizedSlugs')
    })
    const second = await backend.mutation(
      internal.siteSettings.moveSlugsIntoDocuments,
      {},
    )
    expect(second.moved).toBe(0)
  })

  test('a slug a copy already has is kept', async () => {
    const backend = await createOldSettingsBackend()
    await saveProjectSlug(backend, 'bussola', 'en', 'mine')
    await backend.mutation(internal.siteSettings.moveSlugsIntoDocuments, {})
    expect(
      await backend.query(api.content.getEditableDraft, {
        collection: 'project',
        key: 'bussola',
        locale: 'en',
      }),
    ).toMatchObject({ content: { seoSlug: 'mine' } })
  })
})
