import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import type { Id } from './_generated/dataModel'
import {
  EMPTY_SEO_ENTRY,
  EMPTY_SITE_SETTINGS_CONTENT_FIELDS,
} from './model/content/sitesettings'
import {
  toIncomingObjectKeyFromUpload,
  type UploadRequest,
} from './model/media/files'
import {
  stubMediaStorageEnv,
  stubR2Bucket,
} from './model/media/storage.fixture'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'

const ONE_DAY_MS = 24 * 60 * 60 * 1000

const PICTURE: UploadRequest = {
  requestId: '3c0f6a1e-8d2b-4f7a-9e15-6b4d2c7a8f01',
  fileName: 'og-review-agenti.png',
  mime: 'image/png',
  bytes: 88_000,
  widthPx: 1200,
  heightPx: 630,
}
const NEW_PICTURE: UploadRequest = {
  requestId: '9a7e2b4c-1f3d-4c8e-a6b0-5d2e8f1c7a93',
  fileName: 'og-review-agenti-2.png',
  mime: 'image/png',
  bytes: 91_000,
  widthPx: 1200,
  heightPx: 630,
}
const CV: UploadRequest = {
  requestId: '6a1d0b7e-2c4f-4d8a-b3e9-5f7c1a2b3c4d',
  fileName: 'cv.pdf',
  mime: 'application/pdf',
  bytes: 90_000,
  widthPx: null,
  heightPx: null,
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

async function createConfiguredOwner() {
  const owner = await createOwnerBackend()
  stubMediaStorageEnv()
  return { owner, bucket: stubR2Bucket() }
}

/** Upload URL, the browser's PUT, completion: the whole "Carica". */
async function uploadMedia(
  owner: SignedInBackend,
  bucket: ReturnType<typeof stubR2Bucket>,
  request: UploadRequest,
) {
  await owner.action(api.media.createUploadUrl, request)
  bucket.putObject(toIncomingObjectKeyFromUpload(request), {
    contentType: request.mime,
    contentLength: request.bytes,
  })
  return owner.action(api.media.completeUpload, request)
}

async function uploadRecorded(
  owner: SignedInBackend,
  bucket: ReturnType<typeof stubR2Bucket>,
  request: UploadRequest = PICTURE,
) {
  const completion = await uploadMedia(owner, bucket, request)
  if (completion.kind !== 'recorded') {
    throw new Error(`Expected a recorded upload, got ${completion.kind}`)
  }
  return completion.mediaId
}

async function listMedia(owner: SignedInBackend) {
  return (await owner.query(api.media.listMedia, {})).media
}

function saveNoteWithFigure(owner: SignedInBackend, mediaId: string) {
  return owner.mutation(api.notes.createNote, { key: 'figure-note' }).then(() =>
    owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      fields: { slug: 'con-figura' },
      localeEdit: {
        locale: 'it',
        content: {
          title: 'Una figura',
          summary: 'Una nota con una figura.',
          body: `Testo.\n\n::figure[La chat]{media="${mediaId}"}\n`,
        },
      },
    }),
  )
}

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
      })
      expect((await listMedia(owner)).map((entry) => entry.mediaId)).toEqual([
        mediaId,
      ])
    })
  }

  test('a media a scheduled release shows is not deleted', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await owner.mutation(api.media.saveAlt, {
      mediaId,
      locale: 'it',
      alt: 'La chat.',
    })
    const { revision } = await saveNoteWithFigure(owner, mediaId)
    const outcome = await owner.mutation(api.content.publish, {
      selection: [{ collection: 'note', key: 'figure-note', revision }],
      note: '',
      requestId: crypto.randomUUID(),
      scheduledAt: Date.now() + ONE_DAY_MS,
    })
    expect(outcome.status).toBe('scheduled')
    // The draft no longer shows it; the release set for tomorrow still does.
    await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: { locale: 'it', content: { body: 'Testo.' } },
    })

    expect(await owner.mutation(api.media.deleteMedia, { mediaId })).toEqual({
      kind: 'in-use',
    })
    expect(await listMedia(owner)).toMatchObject([
      { mediaId, usages: [{ key: 'figure-note', state: 'scheduled' }] },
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
    ).toEqual({ kind: 'in-use' })
    await owner.finishAllScheduledFunctions(vi.runAllTimers)
    expect(await owner.query(api.media.listDeletedMedia, {})).toMatchObject([
      { mediaId },
    ])
    expect(
      bucket.hasObject(`media/${PICTURE.requestId}/og-review-agenti.png`),
    ).toBe(true)
  })
})

describe('replacing the file of a media', () => {
  test('the media keeps its id, alts and uses; the site shows the new file after the next publish', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await owner.mutation(api.media.saveAlt, {
      mediaId,
      locale: 'it',
      alt: 'Copertina della nota.',
    })
    const { revision } = await saveNoteWithFigure(owner, mediaId)
    const publish = (selection: { revision: number }) =>
      owner.mutation(api.content.publish, {
        selection: [{ collection: 'note', key: 'figure-note', ...selection }],
        note: '',
        requestId: crypto.randomUUID(),
      })
    await publish({ revision })
    const figureSource = async () => {
      const page = await owner.query(api.notes.getPublished, {
        slug: 'con-figura',
      })
      const figure = page?.translations[0]?.blocks.find(
        (block) => block.kind === 'figure',
      )
      return figure?.kind === 'figure' ? figure.image.src : null
    }

    expect(
      await uploadMedia(owner, bucket, {
        ...NEW_PICTURE,
        replacesMediaId: mediaId,
      }),
    ).toEqual({ kind: 'recorded', mediaId })
    expect(await listMedia(owner)).toMatchObject([
      {
        mediaId,
        fileName: 'og-review-agenti-2.png',
        alts: [{ locale: 'it', alt: 'Copertina della nota.' }],
        usages: [{ key: 'figure-note' }, { key: 'figure-note' }],
      },
    ])
    expect(await figureSource()).toContain('/og-review-agenti.png')

    const { revision: next } = await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: { locale: 'it', content: { summary: 'Un’altra sintesi.' } },
    })
    await publish({ revision: next })
    await owner.finishAllScheduledFunctions(vi.runAllTimers)

    expect(await figureSource()).toContain('/og-review-agenti-2.png')
    expect(
      bucket.hasObject(`media/${PICTURE.requestId}/og-review-agenti.png`),
    ).toBe(false)
  })

  test('a file of another kind does not replace an image', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)

    expect(
      await uploadMedia(owner, bucket, { ...CV, replacesMediaId: mediaId }),
    ).toEqual({ kind: 'refused', reason: 'mismatch' })
    expect(await listMedia(owner)).toMatchObject([
      { mediaId, fileName: 'og-review-agenti.png' },
    ])
  })

  test('a replaced media deleted before the publish is listed by its new file', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await uploadMedia(owner, bucket, {
      ...NEW_PICTURE,
      replacesMediaId: mediaId,
    })

    await owner.mutation(api.media.deleteMedia, { mediaId })

    expect(await owner.query(api.media.listDeletedMedia, {})).toMatchObject([
      { mediaId, fileName: 'og-review-agenti-2.png' },
    ])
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
