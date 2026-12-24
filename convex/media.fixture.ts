import { api } from './_generated/api'
import {
  toIncomingObjectKeyFromUpload,
  type UploadRequest,
} from './model/media/files'
import {
  stubMediaStorageEnv,
  stubR2Bucket,
} from './model/media/storage.fixture'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'

/** Media as the media tests upload them: storage stubbed, the whole «Carica». */

export const PICTURE: UploadRequest = {
  requestId: '3c0f6a1e-8d2b-4f7a-9e15-6b4d2c7a8f01',
  fileName: 'og-review-agenti.png',
  mime: 'image/png',
  bytes: 88_000,
  widthPx: 1200,
  heightPx: 630,
}
export const NEW_PICTURE: UploadRequest = {
  requestId: '9a7e2b4c-1f3d-4c8e-a6b0-5d2e8f1c7a93',
  fileName: 'og-review-agenti-2.png',
  mime: 'image/png',
  bytes: 91_000,
  widthPx: 1200,
  heightPx: 630,
}
export const CV: UploadRequest = {
  requestId: '6a1d0b7e-2c4f-4d8a-b3e9-5f7c1a2b3c4d',
  fileName: 'cv.pdf',
  mime: 'application/pdf',
  bytes: 90_000,
  widthPx: null,
  heightPx: null,
}

export async function createConfiguredOwner() {
  const owner = await createOwnerBackend()
  stubMediaStorageEnv()
  return { owner, bucket: stubR2Bucket() }
}

/** Upload URL, the browser's PUT, completion: the whole "Carica". */
export async function uploadMedia(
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

export async function uploadRecorded(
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

export async function listMedia(owner: SignedInBackend) {
  return (await owner.query(api.media.listMedia, {})).media
}

export function saveNoteWithFigure(owner: SignedInBackend, mediaId: string) {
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
