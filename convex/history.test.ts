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
        versionCount: 2,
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
    ])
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
    expect(all.versions).toHaveLength(3)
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
