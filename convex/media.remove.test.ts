import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import type { Id } from './_generated/dataModel'
import {
  createConfiguredOwner,
  CV,
  listMedia,
  PICTURE,
  saveNoteWithFigure,
  uploadRecorded,
} from './media.fixture'
import {
  EMPTY_SEO_ENTRY,
  EMPTY_SITE_SETTINGS_CONTENT_FIELDS,
} from './model/content/sitesettings'
import type { SignedInBackend } from './owner.fixture'

const ONE_DAY_MS = 24 * 60 * 60 * 1000

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

/** Each place a media can be used, written as the CMS writes it. */
const USES = {
  'a note body': (owner: SignedInBackend, mediaId: Id<'media'>) =>
    saveNoteWithFigure(owner, mediaId),
  'the CV in Profilo': (owner: SignedInBackend, mediaId: Id<'media'>) =>
    owner.mutation(api.content.saveDraft, {
      edit: {
        collection: 'profile',
        key: 'main',
        fields: { cvMediaId: mediaId },
      },
    }),
  'a share image (OG)': (owner: SignedInBackend, mediaId: Id<'media'>) =>
    owner.mutation(api.content.saveDraft, {
      edit: {
        collection: 'siteSettings',
        key: 'site',
        localeEdit: {
          locale: 'it',
          content: {
            seo: {
              ...EMPTY_SITE_SETTINGS_CONTENT_FIELDS.seo,
              home: { ...EMPTY_SEO_ENTRY, ogMediaId: mediaId },
            },
          },
        },
      },
    }),
}

describe('deleting a media', () => {
  for (const [place, use] of Object.entries(USES)) {
    test(`a media used by ${place} is not deleted`, async () => {
      const { owner, bucket } = await createConfiguredOwner()
      const request = place === 'the CV in Profilo' ? CV : PICTURE
      const mediaId = await uploadRecorded(owner, bucket, request)
      await use(owner, mediaId)

      expect(await owner.mutation(api.media.deleteMedia, { mediaId })).toEqual({
        kind: 'in-use',
        places: 1,
      })
      expect((await listMedia(owner)).map((entry) => entry.mediaId)).toEqual([
        mediaId,
      ])
    })
  }

  test('a media used in two places says two', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await USES['a note body'](owner, mediaId)
    await USES['a share image (OG)'](owner, mediaId)

    expect(await owner.mutation(api.media.deleteMedia, { mediaId })).toEqual({
      kind: 'in-use',
      places: 2,
    })
  })

  test('a media a scheduled release shows is not deleted', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await owner.mutation(api.media.saveAlt, {
      mediaId,
      locale: 'it',
      alt: 'La chat.',
    })
    const { revision } = await saveNoteWithFigure(owner, mediaId)
    const scheduledAt = Date.now() + ONE_DAY_MS
    const outcome = await owner.mutation(api.content.publish, {
      selection: [{ collection: 'note', key: 'figure-note', revision }],
      note: '',
      requestId: crypto.randomUUID(),
      scheduledAt,
    })
    expect(outcome.status).toBe('scheduled')
    // The draft no longer shows it; the release set for tomorrow still does.
    await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: { locale: 'it', content: { body: 'Testo.' } },
    })

    expect(await owner.mutation(api.media.deleteMedia, { mediaId })).toEqual({
      kind: 'in-use',
      places: 1,
    })
    expect(await listMedia(owner)).toMatchObject([
      // Media says when it goes out.
      {
        mediaId,
        usages: [{ key: 'figure-note', state: 'scheduled', scheduledAt }],
      },
    ])
  })

  test('an unused media goes to the Cestino with its alts and comes back', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await owner.mutation(api.media.saveAlt, {
      mediaId,
      locale: 'it',
      alt: 'Copertina della nota.',
    })

    expect(await owner.mutation(api.media.deleteMedia, { mediaId })).toEqual({
      kind: 'deleted',
    })
    expect(await listMedia(owner)).toEqual([])
    expect(await owner.query(api.media.listDeletedMedia, {})).toMatchObject([
      { mediaId, fileName: 'og-review-agenti.png' },
    ])

    expect(await owner.mutation(api.media.restoreMedia, { mediaId })).toEqual({
      kind: 'restored',
    })
    expect(await owner.query(api.media.listDeletedMedia, {})).toEqual([])
    expect(await listMedia(owner)).toMatchObject([
      { mediaId, alts: [{ locale: 'it', alt: 'Copertina della nota.' }] },
    ])
  })
})

describe('deleting a media for good', () => {
  test('its file leaves storage and its alts go with it', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await owner.mutation(api.media.saveAlt, {
      mediaId,
      locale: 'it',
      alt: 'Copertina della nota.',
    })
    // Only from the Cestino.
    expect(
      await owner.mutation(api.media.deleteMediaForever, { mediaId }),
    ).toEqual({ kind: 'not-found' })
    await owner.mutation(api.media.deleteMedia, { mediaId })

    expect(
      await owner.mutation(api.media.deleteMediaForever, { mediaId }),
    ).toEqual({ kind: 'deleted' })
    await owner.finishAllScheduledFunctions(vi.runAllTimers)

    expect(await owner.query(api.media.listDeletedMedia, {})).toEqual([])
    expect(
      bucket.hasObject(`media/${PICTURE.requestId}/og-review-agenti.png`),
    ).toBe(false)
    expect(
      await owner.run((ctx) => ctx.db.query('mediaAlt').collect()),
    ).toEqual([])
  })
  test('a media a restored note uses again stays', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await saveNoteWithFigure(owner, mediaId)
    await owner.mutation(api.notes.deleteNote, { key: 'figure-note' })
    await owner.mutation(api.media.deleteMedia, { mediaId })
    const [entry] = await owner.query(api.trash.listTrash, {})
    if (entry === undefined) {
      throw new Error('The note is not in the Cestino')
    }
    await owner.mutation(api.trash.restore, { trashId: entry.trashId })

    expect(
      await owner.mutation(api.media.deleteMediaForever, { mediaId }),
    ).toEqual({ kind: 'in-use', places: 1 })
    await owner.finishAllScheduledFunctions(vi.runAllTimers)
    expect(await owner.query(api.media.listDeletedMedia, {})).toMatchObject([
      { mediaId },
    ])
    expect(
      bucket.hasObject(`media/${PICTURE.requestId}/og-review-agenti.png`),
    ).toBe(true)
  })
})

describe('what Attività says of a media', () => {
  test('to the Cestino, back, and for good: one row each, by file name', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)

    await owner.mutation(api.media.deleteMedia, { mediaId })
    await owner.mutation(api.media.restoreMedia, { mediaId })
    await owner.mutation(api.media.deleteMedia, { mediaId })
    await owner.mutation(api.media.deleteMediaForever, { mediaId })

    const fileName = 'og-review-agenti.png'
    const rows = await owner.query(api.activity.listActivity, {})
    expect(rows.map(({ entry }) => entry)).toEqual([
      { kind: 'media-deleted-forever', fileName },
      { kind: 'media-moved-to-trash', fileName },
      { kind: 'media-restored-from-trash', fileName },
      { kind: 'media-moved-to-trash', fileName },
    ])
    expect(rows.every(({ at }) => at > 0)).toBe(true)
  })

  test('a refused delete writes no row', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await saveNoteWithFigure(owner, mediaId)

    await owner.mutation(api.media.deleteMedia, { mediaId })

    expect(await owner.query(api.activity.listActivity, {})).toEqual([])
  })
})
