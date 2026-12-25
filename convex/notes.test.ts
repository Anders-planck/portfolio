import { afterEach, describe, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import type { Id } from './_generated/dataModel'
import type { Locale } from './model/content/locales'
import { MAX_NOTES } from './model/notes/tables'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'
import { keepBlockingFindings } from './publish.fixture'

type Backend = SignedInBackend

const ONE_DAY_MS = 24 * 60 * 60 * 1000

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

interface NoteDraft {
  key: string
  slug: string
  title?: string
  body?: string
  locale?: Locale
}

/** Saves a note's copy (the save creates it if needed); returns the revision. */
function saveNote(backend: Backend, draft: NoteDraft) {
  return backend.mutation(api.notes.saveDraft, {
    key: draft.key,
    fields: { slug: draft.slug, topic: 'ai' },
    localeEdit: {
      locale: draft.locale ?? 'it',
      content: {
        title: draft.title ?? `Nota ${draft.slug}`,
        summary: 'Una sintesi.',
        body: draft.body ?? 'Testo della nota.',
      },
    },
  })
}

/** Creates a note as the CMS does, then saves its copy. */
async function writeNote(backend: Backend, draft: NoteDraft) {
  await backend.mutation(api.notes.createNote, { key: draft.key })
  return saveNote(backend, draft)
}

function publishNote(
  backend: Backend,
  key: string,
  revision: number,
  scheduledAt?: number,
) {
  return backend.mutation(api.content.publish, {
    selection: [{ collection: 'note', key, revision }],
    note: '',
    requestId: crypto.randomUUID(),
    ...(scheduledAt === undefined ? {} : { scheduledAt }),
  })
}

async function writeAndPublishNote(backend: Backend, draft: NoteDraft) {
  const { revision } = await writeNote(backend, draft)
  const outcome = await publishNote(backend, draft.key, revision)
  if (outcome.status !== 'published') {
    throw new Error(`Expected a published note, got ${outcome.status}`)
  }
  return outcome
}

function listPublishedSlugs(backend: Backend) {
  return backend
    .query(api.notes.listPublished, {})
    .then((cards) => cards.map((card) => card.slug))
}

describe('published notes', () => {
  test('a published note is listed and rendered; its draft stays private', async () => {
    const backend = await createOwnerBackend()
    await writeAndPublishNote(backend, {
      key: 'note-review',
      slug: 'review-agenti',
      body: '## Il metodo\n\nChi scrive **non** rivede.',
    })
    await backend.mutation(api.notes.saveDraft, {
      key: 'note-review',
      localeEdit: { locale: 'it', content: { title: 'Bozza non pubblicata' } },
    })

    const page = await backend.query(api.notes.getPublished, {
      slug: 'review-agenti',
    })

    expect(page?.translations).toMatchObject([
      {
        locale: 'it',
        title: [{ kind: 'text', text: 'Nota review-agenti' }],
        outline: [{ id: 'il-metodo', label: 'Il metodo', level: 2 }],
        blocks: [
          { kind: 'heading', id: 'il-metodo' },
          {
            kind: 'paragraph',
            inlines: [
              { text: 'Chi scrive ' },
              { text: 'non', marks: ['strong'] },
              { text: ' rivede.' },
            ],
          },
        ],
      },
    ])
    expect(await listPublishedSlugs(backend)).toEqual(['review-agenti'])
  })

  test('a note never published is neither listed nor readable', async () => {
    const backend = await createOwnerBackend()
    await writeNote(backend, { key: 'note-draft', slug: 'solo-bozza' })

    expect(await listPublishedSlugs(backend)).toEqual([])
    expect(
      await backend.query(api.notes.getPublished, { slug: 'solo-bozza' }),
    ).toBeNull()
  })

  test('next is the older published note, skipping unpublished ones', async () => {
    vi.useFakeTimers()
    const backend = await createOwnerBackend()
    await writeAndPublishNote(backend, { key: 'note-first', slug: 'prima' })
    vi.advanceTimersByTime(ONE_DAY_MS)
    await writeNote(backend, { key: 'note-middle', slug: 'in-scrittura' })
    vi.advanceTimersByTime(ONE_DAY_MS)
    await writeAndPublishNote(backend, { key: 'note-last', slug: 'ultima' })

    const latest = await backend.query(api.notes.getPublished, {
      slug: 'ultima',
    })
    const oldest = await backend.query(api.notes.getPublished, {
      slug: 'prima',
    })

    expect(latest?.next?.slug).toBe('prima')
    expect(oldest?.next).toBeNull()
    expect(await listPublishedSlugs(backend)).toEqual(['ultima', 'prima'])
  })

  test('a metric reference renders the verified figure in each locale', async () => {
    const backend = await createOwnerBackend()
    await backend.mutation(api.metrics.createMetric, {
      key: 'test-files',
      label: 'file di test',
      unit: 'conteggi',
      format: 'count',
      source: { kind: 'manual' },
    })
    await backend.mutation(api.metrics.recordManualCount, {
      key: 'test-files',
      value: 8489,
      countedAt: Date.UTC(2026, 10, 20),
      evidence: 'Conteggio a mano',
    })
    const { revision } = await writeNote(backend, {
      key: 'note-metric',
      slug: 'con-metrica',
      body: 'Ho scritto {{m:test-files}} file.\n\n::metric[file di test]{key="test-files"}',
    })
    await publishNote(backend, 'note-metric', revision)

    const page = await backend.query(api.notes.getPublished, {
      slug: 'con-metrica',
    })

    expect(page?.translations[0]?.blocks).toMatchObject([
      { inlines: [{}, { kind: 'metric', text: '8.489' }, {}] },
      { kind: 'metric', reading: { text: '8.489' } },
    ])
  })
})

describe('publishing a note', () => {
  test('a free numeral in the body blocks the publish', async () => {
    const backend = await createOwnerBackend()
    const { revision } = await writeNote(backend, {
      key: 'note-numeral',
      slug: 'numeri',
      body: 'Ho trovato 3 buchi.',
    })

    const outcome = await publishNote(backend, 'note-numeral', revision)

    expect(keepBlockingFindings(outcome)).toMatchObject({
      status: 'blocked',
      findings: [{ rule: 'free-numeral', field: 'body', locale: 'it' }],
    })
    expect(await listPublishedSlugs(backend)).toEqual([])
  })

  test('a draft saved after the review is stale and publishes nothing', async () => {
    const backend = await createOwnerBackend()
    const { revision } = await writeNote(backend, {
      key: 'note-stale',
      slug: 'cambiata',
    })
    await backend.mutation(api.notes.saveDraft, {
      key: 'note-stale',
      localeEdit: { locale: 'it', content: { body: 'Cambiata.' } },
    })

    const outcome = await publishNote(backend, 'note-stale', revision)

    expect(outcome.status).toBe('stale')
  })

  test('a scheduled note is listed as scheduled, then goes live', async () => {
    vi.useFakeTimers()
    const backend = await createOwnerBackend()
    const { revision } = await writeNote(backend, {
      key: 'note-later',
      slug: 'domani',
    })
    const scheduledAt = Date.now() + ONE_DAY_MS

    await publishNote(backend, 'note-later', revision, scheduledAt)

    expect(await backend.query(api.notes.listNotes, {})).toMatchObject([
      { key: 'note-later', publication: { kind: 'scheduled', scheduledAt } },
    ])
    expect(await listPublishedSlugs(backend)).toEqual([])

    vi.advanceTimersByTime(ONE_DAY_MS)
    await backend.finishInProgressScheduledFunctions()

    expect(await listPublishedSlugs(backend)).toEqual(['domani'])
    expect(await backend.query(api.notes.listNotes, {})).toMatchObject([
      { publication: { kind: 'published' } },
    ])
  })
})

describe('the CMS', () => {
  test('creating the same note twice (double click) makes one note', async () => {
    const backend = await createOwnerBackend()

    await backend.mutation(api.notes.createNote, { key: 'note-double' })
    await backend.mutation(api.notes.createNote, { key: 'note-double' })

    expect(await backend.query(api.notes.listNotes, {})).toMatchObject([
      { key: 'note-double', title: '', publication: { kind: 'draft' } },
    ])
  })

  test('a note key that is not an editor id is refused', async () => {
    const backend = await createOwnerBackend()

    await expect(
      backend.mutation(api.notes.createNote, { key: 'Not a key!' }),
    ).rejects.toThrow()
  })

  test('the editor shows the draft, its preview and the rules it breaks', async () => {
    const backend = await createOwnerBackend()
    await writeNote(backend, {
      key: 'note-editor',
      slug: 'Slug Sbagliato',
      body: '## Prima\n\n::video{}',
    })

    const editable = await backend.query(api.notes.getEditableNote, {
      key: 'note-editor',
      locale: 'it',
    })

    expect(editable).toMatchObject({
      revision: 1,
      fields: { slug: 'Slug Sbagliato', topic: 'ai' },
      translatedLocales: ['it'],
      publication: { kind: 'draft' },
      preview: { outline: [{ id: 'prima' }], readingMinutes: 1 },
    })
    expect(editable?.findings.map((finding) => finding.rule)).toEqual([
      // Only Italian is written: each translation is missing (a warning).
      'translation-coverage',
      'translation-coverage',
      'translation-coverage',
      'note-slug',
      'note-unknown-directive',
    ])
  })

  test('an unknown note opens as null; an untranslated locale as empty', async () => {
    const backend = await createOwnerBackend()
    await writeNote(backend, { key: 'note-italian', slug: 'italiana' })

    expect(
      await backend.query(api.notes.getEditableNote, {
        key: 'note-missing',
        locale: 'it',
      }),
    ).toBeNull()
    expect(
      await backend.query(api.notes.getEditableNote, {
        key: 'note-italian',
        locale: 'de',
      }),
    ).toMatchObject({ content: { title: '', summary: '', body: '' } })
  })
})

// Notes across releases: slugs no two notes may share (live, scheduled or
// draft), a public date that publishing again never moves, editor keys.

async function readPublishedDates(backend: Backend) {
  const cards = await backend.query(api.notes.listPublished, {})
  return cards.map(({ slug, publishedAt }) => [slug, publishedAt])
}

describe('slugs', () => {
  test('a live slug stays taken after its note’s draft is renamed', async () => {
    const backend = await createOwnerBackend()
    await writeAndPublishNote(backend, { key: 'note-first', slug: 'condiviso' })
    await saveNote(backend, { key: 'note-first', slug: 'rinominato' })

    const { revision } = await saveNote(backend, {
      key: 'note-second',
      slug: 'condiviso',
    })
    const outcome = await publishNote(backend, 'note-second', revision)

    expect(keepBlockingFindings(outcome)).toMatchObject({
      status: 'blocked',
      findings: [{ rule: 'note-slug-taken', key: 'note-second' }],
    })
  })

  test('a slug in a pending scheduled release is taken', async () => {
    const backend = await createOwnerBackend()
    const scheduled = await saveNote(backend, {
      key: 'note-later',
      slug: 'domani',
    })
    await publishNote(
      backend,
      'note-later',
      scheduled.revision,
      Date.now() + ONE_DAY_MS,
    )
    await saveNote(backend, { key: 'note-later', slug: 'rinominato' })

    const { revision } = await saveNote(backend, {
      key: 'note-now',
      slug: 'domani',
    })
    const outcome = await publishNote(backend, 'note-now', revision)

    expect(keepBlockingFindings(outcome)).toMatchObject({
      status: 'blocked',
      findings: [{ rule: 'note-slug-taken' }],
    })
  })
})

describe('public date', () => {
  test('publishing an edit or rolling back keeps the first date and the order', async () => {
    vi.useFakeTimers()
    const backend = await createOwnerBackend()
    const { releaseId: firstRelease } = await writeAndPublishNote(backend, {
      key: 'note-old',
      slug: 'vecchia',
    })
    vi.advanceTimersByTime(ONE_DAY_MS)
    await writeAndPublishNote(backend, { key: 'note-new', slug: 'nuova' })
    const datesBefore = await readPublishedDates(backend)

    vi.advanceTimersByTime(ONE_DAY_MS)
    await writeAndPublishNote(backend, { key: 'note-old', slug: 'vecchia' })
    expect(await readPublishedDates(backend)).toEqual(datesBefore)

    vi.advanceTimersByTime(ONE_DAY_MS)
    await backend.mutation(api.content.rollback, {
      releaseId: firstRelease,
      requestId: crypto.randomUUID(),
    })
    expect(await readPublishedDates(backend)).toEqual(
      datesBefore.filter(([slug]) => slug === 'vecchia'),
    )
  })

  test('a scheduled note is dated when it went live, not when it was scheduled', async () => {
    vi.useFakeTimers()
    const backend = await createOwnerBackend()
    const { revision } = await saveNote(backend, {
      key: 'note-later',
      slug: 'domani',
    })
    const scheduledAt = Date.now() + ONE_DAY_MS
    await publishNote(backend, 'note-later', revision, scheduledAt)

    vi.advanceTimersByTime(ONE_DAY_MS)
    await backend.finishInProgressScheduledFunctions()

    const [[, publishedAt] = []] = await readPublishedDates(backend)
    expect(publishedAt).toBeGreaterThanOrEqual(scheduledAt)
  })
})

describe('note keys and limits', () => {
  test('saving under a key the editor never makes is refused', async () => {
    const backend = await createOwnerBackend()

    await expect(
      saveNote(backend, { key: 'Not a key!', slug: 'nota' }),
    ).rejects.toThrow()
  })

  test('creating a note past the limit is refused as a result the CMS shows', async () => {
    const backend = await createOwnerBackend()
    await backend.run(async (ctx) => {
      for (let index = 0; index < MAX_NOTES; index += 1) {
        await ctx.db.insert('notes', {
          key: `note-filler-${String(index)}`,
          slug: '',
          topic: 'ai',
          linkedProjectKeys: [],
          revision: 0,
          createdAt: 0,
          updatedAt: 0,
        })
      }
    })

    expect(
      await backend.mutation(api.notes.createNote, { key: 'note-one-more' }),
    ).toEqual({ kind: 'limit-reached' })
    // What `note-limit` asks ("eliminane qualcuna") makes room.
    await backend.mutation(api.notes.deleteNote, { key: 'note-filler-0' })
    expect(
      await backend.mutation(api.notes.createNote, { key: 'note-one-more' }),
    ).toMatchObject({ kind: 'created' })
  })
})

test('a listed note carries its key, which a renamed slug does not change', async () => {
  const backend = await createOwnerBackend()
  await writeAndPublishNote(backend, { key: 'note-first', slug: 'prima' })
  const { revision } = await saveNote(backend, {
    key: 'note-first',
    slug: 'rinominata',
  })
  await publishNote(backend, 'note-first', revision)

  expect(await backend.query(api.notes.listPublished, {})).toMatchObject([
    { key: 'note-first', slug: 'rinominata' },
  ])
})

async function restoreFromTrash(
  backend: Backend,
  entry: { trashId: Id<'trash'> } | undefined,
) {
  if (entry === undefined) {
    throw new Error('Nothing in the trash')
  }
  await backend.mutation(api.trash.restore, { trashId: entry.trashId })
}

describe('deleting a note', () => {
  test('a draft goes to the trash whole, and comes back as a draft', async () => {
    const backend = await createOwnerBackend()
    await writeNote(backend, { key: 'note-bozza', slug: 'bozza' })

    expect(
      await backend.mutation(api.notes.deleteNote, { key: 'note-bozza' }),
    ).toEqual({ kind: 'deleted' })

    expect(await backend.query(api.notes.listNotes, {})).toEqual([])
    const [entry] = await backend.query(api.trash.listTrash, {})
    expect(entry).toMatchObject({ collection: 'note', title: 'Nota bozza' })
    await restoreFromTrash(backend, entry)
    expect(await backend.query(api.notes.listNotes, {})).toMatchObject([
      { key: 'note-bozza', publication: { kind: 'draft' } },
    ])
  })

  test('a published note stays online until the next publish takes it off in every locale', async () => {
    const backend = await createOwnerBackend()
    await writeAndPublishNote(backend, { key: 'note-via', slug: 'via' })
    const { revision } = await saveNote(backend, {
      key: 'note-via',
      slug: 'via',
      locale: 'en',
      title: 'Gone note',
    })
    await publishNote(backend, 'note-via', revision)

    await backend.mutation(api.notes.deleteNote, { key: 'note-via' })
    const [trashed] = await backend.query(api.trash.listTrash, {})

    expect(await listPublishedSlugs(backend)).toEqual(['via'])
    const { documents } = await backend.query(
      api.publishing.getPendingChanges,
      {},
    )
    // Pubblica says when it was deleted and which address stops answering.
    expect(documents).toMatchObject([
      {
        collection: 'note',
        key: 'note-via',
        change: 'removal',
        deletedAt: trashed?.deletedAt,
        slug: 'via',
      },
    ])
    const outcome = await publishNote(
      backend,
      'note-via',
      documents[0]?.revision ?? 0,
    )

    expect(outcome.status).toBe('published')
    expect(await listPublishedSlugs(backend)).toEqual([])
    expect(
      await backend.query(api.notes.getPublished, { slug: 'via' }),
    ).toBeNull()
    expect(
      (await backend.query(api.publishing.getPendingChanges, {})).documents,
    ).toEqual([])
  })

  test('a note taken off the site and restored is a draft that was released', async () => {
    const backend = await createOwnerBackend()
    await writeAndPublishNote(backend, { key: 'note-via', slug: 'via' })
    await backend.mutation(api.notes.deleteNote, { key: 'note-via' })
    await publishNote(backend, 'note-via', -1)
    const [entry] = await backend.query(api.trash.listTrash, {})
    await restoreFromTrash(backend, entry)

    expect(
      await backend.query(api.notes.getEditableNote, {
        key: 'note-via',
        locale: 'it',
      }),
    ).toMatchObject({ publication: { kind: 'draft' }, wasReleased: true })
  })

  test('a note never released says so', async () => {
    const backend = await createOwnerBackend()
    await writeNote(backend, { key: 'note-bozza', slug: 'bozza' })

    expect(
      await backend.query(api.notes.getEditableNote, {
        key: 'note-bozza',
        locale: 'it',
      }),
    ).toMatchObject({ wasReleased: false })
  })

  test('a scheduled note is unscheduled: it never goes live', async () => {
    vi.useFakeTimers()
    const backend = await createOwnerBackend()
    const { revision } = await writeNote(backend, {
      key: 'note-poi',
      slug: 'poi',
    })
    await publishNote(backend, 'note-poi', revision, Date.now() + ONE_DAY_MS)

    await backend.mutation(api.notes.deleteNote, { key: 'note-poi' })
    vi.advanceTimersByTime(ONE_DAY_MS)
    await backend.finishInProgressScheduledFunctions()

    expect(await listPublishedSlugs(backend)).toEqual([])
    const [entry] = await backend.query(api.trash.listTrash, {})
    await restoreFromTrash(backend, entry)
    expect(await backend.query(api.notes.listNotes, {})).toMatchObject([
      { key: 'note-poi', publication: { kind: 'draft' } },
    ])
  })
})

describe('cancelling a schedule', () => {
  test('the note is a draft again, as it was, and never goes live', async () => {
    vi.useFakeTimers()
    const backend = await createOwnerBackend()
    const { revision } = await writeNote(backend, {
      key: 'note-annullata',
      slug: 'annullata',
    })
    await publishNote(
      backend,
      'note-annullata',
      revision,
      Date.now() + ONE_DAY_MS,
    )

    expect(
      await backend.mutation(api.notes.cancelSchedule, {
        key: 'note-annullata',
      }),
    ).toEqual({ kind: 'cancelled' })
    vi.advanceTimersByTime(ONE_DAY_MS)
    await backend.finishInProgressScheduledFunctions()

    expect(await listPublishedSlugs(backend)).toEqual([])
    expect(await backend.query(api.notes.listNotes, {})).toMatchObject([
      { key: 'note-annullata', publication: { kind: 'draft' } },
    ])
    expect(
      await backend.mutation(api.notes.cancelSchedule, {
        key: 'note-annullata',
      }),
    ).toEqual({ kind: 'not-scheduled' })
  })
})
