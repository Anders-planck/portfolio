import { describe, expect, test } from 'vitest'

import { api } from './_generated/api'
import {
  createOwnerBackend,
  requireFirst,
  saveWrittenProfile,
  type SignedInBackend,
} from './owner.fixture'

function saveSubtitle(
  backend: SignedInBackend,
  locale: 'it' | 'en',
  subtitle: string,
) {
  return backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'profile',
      key: 'main',
      localeEdit: { locale, content: { subtitle } },
    },
  })
}

async function publishCurrentDraft(backend: SignedInBackend, note: string) {
  const { revision } = await backend.mutation(api.content.saveDraft, {
    edit: { collection: 'profile', key: 'main' },
  })
  await backend.mutation(api.content.publish, {
    selection: [{ collection: 'profile', key: 'main', revision }],
    note,
    requestId: crypto.randomUUID(),
  })
}

async function readDraftSubtitles(backend: SignedInBackend) {
  const draft = await Promise.all(
    (['it', 'en'] as const).map(async (locale) => {
      const editable = await backend.query(api.content.getEditableDraft, {
        collection: 'profile',
        key: 'main',
        locale,
      })
      return editable.collection === 'profile'
        ? editable.content.subtitle
        : null
    }),
  )
  return draft
}

describe('version history', () => {
  test('a published document has its versions listed with their note and change count', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await saveSubtitle(backend, 'it', 'Uno')
    await publishCurrentDraft(backend, 'Prima')
    await saveSubtitle(backend, 'it', 'Due')
    await publishCurrentDraft(backend, 'Seconda')

    const { documents, isTruncated } = await backend.query(
      api.history.listDocuments,
      {},
    )
    expect(isTruncated).toBe(false)
    expect(documents).toEqual([
      expect.objectContaining({
        collection: 'profile',
        key: 'main',
        // Its two publishes and the Profile before the first one.
        versionCount: 3,
      }),
    ])
    const versions = await backend.query(api.history.listVersions, {
      collection: 'profile',
      key: 'main',
    })
    expect(
      versions.versions.map(({ note, isLive, changeCount }) => ({
        note,
        isLive,
        changeCount,
      })),
    ).toEqual([
      { note: 'Seconda', isLive: true, changeCount: 1 },
      // The first version writes the whole Profile (`saveWrittenProfile`).
      { note: 'Prima', isLive: false, changeCount: 21 },
      { note: null, isLive: false, changeCount: 1 },
    ])
  })
})

describe('initial version', () => {
  test('the first publish keeps the document as it was before it as its oldest version, which restores', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await publishCurrentDraft(backend, 'Prima')
    const profile = { collection: 'profile', key: 'main' } as const

    const { versions } = await backend.query(api.history.listVersions, profile)
    const oldest = versions.at(-1)
    if (oldest === undefined) {
      throw new Error('Expected versions')
    }
    await backend.mutation(api.history.restore, { versionId: oldest.versionId })

    expect(versions.map(({ kind, note }) => ({ kind, note }))).toEqual([
      { kind: 'published', note: 'Prima' },
      { kind: 'initial', note: null },
    ])
    expect(await readDraftSubtitles(backend)).toEqual(['', ''])
  })
})

describe('a publish with nothing new', () => {
  test('publishing a draft the same as the live version adds no version', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await publishCurrentDraft(backend, 'Prima')
    const profile = { collection: 'profile', key: 'main' } as const
    const before = await backend.query(api.history.listVersions, profile)

    await publishCurrentDraft(backend, 'Di nuovo')

    const after = await backend.query(api.history.listVersions, profile)
    expect(after.versions).toEqual(before.versions)
    const { documents } = await backend.query(api.history.listDocuments, {})
    expect(documents).toEqual([expect.objectContaining({ versionCount: 2 })])
  })
})

describe('version detail, paging and restore', () => {
  test('the oldest version listed is diffed against its real predecessor, and more can be asked for', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await saveSubtitle(backend, 'it', 'Uno')
    await publishCurrentDraft(backend, 'Prima')
    await saveSubtitle(backend, 'it', 'Due')
    await publishCurrentDraft(backend, 'Seconda')
    await saveSubtitle(backend, 'it', 'Tre')
    await publishCurrentDraft(backend, 'Terza')
    const profile = { collection: 'profile', key: 'main' } as const

    const page = await backend.query(api.history.listVersions, {
      ...profile,
      limit: 2,
    })
    const all = await backend.query(api.history.listVersions, profile)

    expect(page.hasMore).toBe(true)
    expect(page.versions.map(({ note, changeCount }) => [note, changeCount]))
      // "Seconda" changed one field since "Prima", not the whole document.
      .toEqual([
        ['Terza', 1],
        ['Seconda', 1],
      ])
    expect(all.hasMore).toBe(false)
    // The three publishes and the Profile before the first one.
    expect(all.versions).toHaveLength(4)
  })

  test('a version shows what it changed and what restoring it would change in the draft', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await saveSubtitle(backend, 'it', 'Uno')
    await publishCurrentDraft(backend, 'Prima')
    await saveSubtitle(backend, 'it', 'Due')
    await publishCurrentDraft(backend, 'Seconda')
    const versions = await backend.query(api.history.listVersions, {
      collection: 'profile',
      key: 'main',
    })
    const first = requireFirst(versions.versions.slice(1))

    const detail = await backend.query(api.history.getVersionDetail, {
      versionId: first.versionId,
    })

    expect(detail).toMatchObject({
      kind: 'found',
      changesToDraft: [
        { field: 'subtitle', locale: 'it', before: 'Due', after: 'Uno' },
      ],
    })
  })

  test('a version names the draft locales restoring it would delete, and none when there are none', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await saveSubtitle(backend, 'it', 'Uno')
    await publishCurrentDraft(backend, 'Prima')
    const { versions } = await backend.query(api.history.listVersions, {
      collection: 'profile',
      key: 'main',
    })
    const { versionId } = requireFirst(versions)
    const readDropped = async () =>
      backend
        .query(api.history.getVersionDetail, { versionId })
        .then((detail) =>
          detail.kind === 'found' ? detail.droppedLocales : null,
        )

    expect(await readDropped()).toEqual([])
    await saveSubtitle(backend, 'en', 'Two')
    expect(await readDropped()).toEqual(['en'])
  })

  test('restoring a version makes the draft exactly it, a locale added since included, and publishes nothing', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await saveSubtitle(backend, 'it', 'Uno')
    await publishCurrentDraft(backend, 'Prima')
    await saveSubtitle(backend, 'it', 'Due')
    await saveSubtitle(backend, 'en', 'Two')
    const first = requireFirst(
      (
        await backend.query(api.history.listVersions, {
          collection: 'profile',
          key: 'main',
        })
      ).versions,
    )

    const outcome = await backend.mutation(api.history.restore, {
      versionId: first.versionId,
    })

    expect(outcome).toEqual({ kind: 'restored' })
    expect(await readDraftSubtitles(backend)).toEqual(['Uno', ''])
    expect(
      (await backend.query(api.publishing.getPendingChanges, {})).documents,
    ).toEqual([])
  })
})
