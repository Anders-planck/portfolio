import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'

const EXPO = { collection: 'project' as const, key: 'expo' }

async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await backend.mutation(internal.seed.publishSeedContent, {})
  return backend
}

async function readRows(backend: SignedInBackend, locale: 'en' | 'fr' = 'en') {
  const document = await backend.query(api.translations.getDocument, {
    document: EXPO,
    locale,
  })
  if (document.status !== 'ready') {
    throw new Error('The seed has the Expo project')
  }
  return document
}

function toRow(
  rows: Awaited<ReturnType<typeof readRows>>['rows'],
  field: string,
) {
  const row = rows.find((entry) => entry.field === field)
  if (row === undefined) {
    throw new Error(`No field ${field}`)
  }
  return row
}

async function writeEnglish(
  backend: SignedInBackend,
  field: string,
  text: string,
) {
  const { revision } = await readRows(backend)
  return backend.mutation(api.translations.saveText, {
    document: EXPO,
    locale: 'en',
    field,
    text,
    revision,
  })
}

describe('the translation matrix', () => {
  test('lists every document that has Italian copy, a locale with nothing written as missing', async () => {
    const backend = await createSeededBackend()

    const overview = await backend.query(api.translations.getOverview, {})

    const expo = overview.find(({ key }) => key === 'expo')
    expect(expo?.title).toBe('Expo Mutual TLS')
    const english = expo?.cells.find(({ locale }) => locale === 'en')?.tally
    expect(english?.total).toBeGreaterThan(0)
    expect(english?.missing).toBe(english?.total)
  })
})

describe('side-by-side editing', () => {
  test('writes only the field edited and never stores the others as empty', async () => {
    const backend = await createSeededBackend()

    const outcome = await writeEnglish(backend, 'title', 'Expo Mutual TLS EN')
    expect(outcome.kind).toBe('saved')
    await writeEnglish(backend, 'line', 'A line in English')

    const { rows } = await readRows(backend)
    expect(toRow(rows, 'title').text).toBe('Expo Mutual TLS EN')
    expect(toRow(rows, 'line').text).toBe('A line in English')
    // Italian is untouched, and a field never written stays missing.
    expect(toRow(rows, 'title').source).toBe('Expo Mutual TLS')
    expect(toRow(rows, 'problem').state).toBe('missing')
  })

  test('a save from a draft the owner no longer sees writes nothing', async () => {
    const backend = await createSeededBackend()
    const { revision } = await readRows(backend)
    await writeEnglish(backend, 'title', 'First')

    const outcome = await backend.mutation(api.translations.saveText, {
      document: EXPO,
      locale: 'en',
      field: 'title',
      text: 'Second',
      revision,
    })

    expect(outcome).toEqual({ kind: 'stale' })
    expect(toRow((await readRows(backend)).rows, 'title').text).toBe('First')
  })

  test('a field the Italian does not have is refused', async () => {
    const backend = await createSeededBackend()
    expect(await writeEnglish(backend, 'nope', 'x')).toEqual({
      kind: 'refused',
      reason: 'no-such-field',
    })
  })

  test('a list entry the locale lacks is added blank and only the written text is filled', async () => {
    const backend = await createSeededBackend()

    await writeEnglish(backend, 'architecture.0.title', 'Layer one')

    const { rows } = await readRows(backend)
    expect(toRow(rows, 'architecture.0.title').text).toBe('Layer one')
    expect(toRow(rows, 'architecture.0.detail').state).toBe('missing')
  })
})

describe('staleness and review', () => {
  test('a translation is to review until marked, reviewed after, stale when the Italian changes', async () => {
    const backend = await createSeededBackend()
    await writeEnglish(backend, 'title', 'Expo Mutual TLS EN')
    expect(toRow((await readRows(backend)).rows, 'title').state).toBe(
      'to-review',
    )

    const reviewed = await backend.mutation(api.translations.markReviewed, {
      document: EXPO,
      locale: 'en',
      fields: ['title'],
      revision: (await readRows(backend)).revision,
    })
    expect(reviewed).toEqual({ kind: 'marked', marked: 1 })
    expect(toRow((await readRows(backend)).rows, 'title').state).toBe(
      'reviewed',
    )

    const { revision } = await readRows(backend)
    await backend.mutation(api.content.saveDraft, {
      edit: {
        collection: 'project',
        key: 'expo',
        localeEdit: { locale: 'it', content: { title: 'Expo con mTLS' } },
      },
    })
    const after = await readRows(backend)
    expect(after.revision).toBeGreaterThan(revision)
    expect(toRow(after.rows, 'title').state).toBe('stale')

    // Editing the English after the review makes it a draft again.
    await writeEnglish(backend, 'title', 'Expo with mTLS')
    expect(toRow((await readRows(backend)).rows, 'title').state).toBe(
      'to-review',
    )
  })

  test('marking a field nobody wrote does nothing', async () => {
    const backend = await createSeededBackend()
    expect(
      await backend.mutation(api.translations.markReviewed, {
        document: EXPO,
        locale: 'fr',
        fields: ['title'],
        revision: (await readRows(backend, 'fr')).revision,
      }),
    ).toEqual({ kind: 'marked', marked: 0 })
  })

  test('a review of a draft that changed since it was read marks nothing', async () => {
    const backend = await createSeededBackend()
    await writeEnglish(backend, 'title', 'Expo Mutual TLS EN')
    const { revision } = await readRows(backend)
    await writeEnglish(backend, 'line', 'A line')

    const outcome = await backend.mutation(api.translations.markReviewed, {
      document: EXPO,
      locale: 'en',
      fields: ['title'],
      revision,
    })

    expect(outcome).toEqual({ kind: 'stale' })
    expect(toRow((await readRows(backend)).rows, 'title').state).toBe(
      'to-review',
    )
  })

  test('too many fields, or too long a text, is refused, not thrown', async () => {
    const backend = await createSeededBackend()
    const { revision } = await readRows(backend)

    expect(
      await backend.mutation(api.translations.markReviewed, {
        document: EXPO,
        locale: 'en',
        fields: Array.from({ length: 501 }, (_, at) => `f${String(at)}`),
        revision,
      }),
    ).toEqual({ kind: 'refused', reason: 'too-many-fields' })
    expect(await writeEnglish(backend, 'title', 'x'.repeat(50_001))).toEqual({
      kind: 'refused',
      reason: 'too-long',
    })
  })
})

describe('the glossary', () => {
  beforeEach(() => {
    vi.stubEnv(
      'RESERVED_TERMS_SALT',
      'a-test-salt-that-is-at-least-thirty-two-bytes',
    )
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test('keeps terms, replaces a rule, removes a term and forgives a repeat', async () => {
    const backend = await createOwnerBackend()
    await backend.mutation(api.translations.saveGlossaryEntry, {
      term: 'diff',
      rule: { kind: 'keep' },
    })
    await backend.mutation(api.translations.saveGlossaryEntry, {
      term: 'lastra',
      rule: { kind: 'translate', en: 'slab', fr: 'plaque', de: 'Platte' },
    })
    await backend.mutation(api.translations.saveGlossaryEntry, {
      term: 'lastra',
      rule: { kind: 'translate', en: 'slab', fr: 'dalle', de: 'Platte' },
    })

    expect(await backend.query(api.translations.listGlossaryTerms, {})).toEqual(
      [
        { term: 'diff', rule: { kind: 'keep' } },
        {
          term: 'lastra',
          rule: { kind: 'translate', en: 'slab', fr: 'dalle', de: 'Platte' },
        },
      ],
    )

    await backend.mutation(api.translations.removeGlossaryEntry, {
      term: 'diff',
    })
    await backend.mutation(api.translations.removeGlossaryEntry, {
      term: 'diff',
    })
    expect(
      (await backend.query(api.translations.listGlossaryTerms, {})).map(
        ({ term }) => term,
      ),
    ).toEqual(['lastra'])
  })

  test('the seed holds the mockup glossary once and never undoes the owner', async () => {
    const backend = await createSeededBackend()
    const terms = async () =>
      (await backend.query(api.translations.listGlossaryTerms, {})).map(
        ({ term }) => term,
      )
    expect(await terms()).toContain('lastra')

    await backend.mutation(api.translations.removeGlossaryEntry, {
      term: 'lastra',
    })
    await backend.mutation(internal.seed.publishSeedContent, {})

    expect(await terms()).not.toContain('lastra')
  })

  test('refuses a reserved term, an empty term and a text that is too long', async () => {
    const backend = await createOwnerBackend()
    await backend.mutation(api.rules.addTerm, { term: 'Quuxbrand' })

    expect(
      await backend.mutation(api.translations.saveGlossaryEntry, {
        term: 'quux-brand',
        rule: { kind: 'keep' },
      }),
    ).toEqual({ kind: 'refused', reason: 'reserved-term' })
    expect(
      await backend.mutation(api.translations.saveGlossaryEntry, {
        term: ' ',
        rule: { kind: 'keep' },
      }),
    ).toEqual({ kind: 'refused', reason: 'empty-term' })
    expect(
      await backend.mutation(api.translations.saveGlossaryEntry, {
        term: 'x'.repeat(200),
        rule: { kind: 'keep' },
      }),
    ).toEqual({ kind: 'refused', reason: 'too-long' })
  })
})
