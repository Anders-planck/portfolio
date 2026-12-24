import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import type { Id } from './_generated/dataModel'
import {
  createConfiguredOwner,
  CV,
  listMedia,
  NEW_PICTURE,
  PICTURE,
  saveNoteWithFigure,
  uploadMedia,
  uploadRecorded,
} from './media.fixture'
import type { SignedInBackend } from './owner.fixture'

const ONE_DAY_MS = 24 * 60 * 60 * 1000
const OLD_KEY = `media/${PICTURE.requestId}/og-review-agenti.png`
const NEW_KEY = `media/${NEW_PICTURE.requestId}/og-review-agenti-2.png`
const THIRD_REQUEST_ID = '4b8c1d2e-3f4a-4b5c-8d6e-7f8a9b0c1d2e'
const THIRD_KEY = `media/${THIRD_REQUEST_ID}/og-review-agenti-2.png`

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function publish(
  owner: SignedInBackend,
  release: {
    revision?: number
    media?: { mediaId: Id<'media'>; objectKey: string }[]
    scheduledAt?: number
  },
) {
  return owner.mutation(api.content.publish, {
    selection:
      release.revision === undefined
        ? []
        : [
            {
              collection: 'note',
              key: 'figure-note',
              revision: release.revision,
            },
          ],
    ...(release.media === undefined ? {} : { media: release.media }),
    ...(release.scheduledAt === undefined
      ? {}
      : { scheduledAt: release.scheduledAt }),
    note: '',
    requestId: crypto.randomUUID(),
  })
}

async function figureSource(owner: SignedInBackend) {
  const page = await owner.query(api.notes.getPublished, {
    slug: 'con-figura',
  })
  const figure = page?.translations[0]?.blocks.find(
    (block) => block.kind === 'figure',
  )
  return figure?.kind === 'figure' ? figure.image.src : null
}

async function rollback(owner: SignedInBackend, releaseId: Id<'releases'>) {
  await owner.mutation(api.content.rollback, {
    releaseId,
    requestId: crypto.randomUUID(),
  })
  await owner.finishAllScheduledFunctions(vi.runAllTimers)
}

function comeDue(owner: SignedInBackend) {
  vi.advanceTimersByTime(ONE_DAY_MS + 1)
  return owner.finishAllScheduledFunctions(vi.runAllTimers)
}

/** The schedule-failed row Attività shows last. */
async function failureActivity(owner: SignedInBackend) {
  const rows = await owner.run((ctx) =>
    ctx.db.query('activity').withIndex('by_at').order('desc').take(10),
  )
  return rows.find(({ entry }) => entry.kind === 'schedule-failed')?.entry
}

async function pendingMedia(owner: SignedInBackend) {
  return (await owner.query(api.publishing.getPendingChanges, {})).media
}

/** A live note showing the picture, and the picture's file replaced. */
async function publishThenReplace() {
  const { owner, bucket } = await createConfiguredOwner()
  const mediaId = await uploadRecorded(owner, bucket)
  await owner.mutation(api.media.saveAlt, {
    mediaId,
    locale: 'it',
    alt: 'Copertina della nota.',
  })
  const { revision } = await saveNoteWithFigure(owner, mediaId)
  const first = await publish(owner, { revision })
  if (first.status !== 'published') {
    throw new Error(`Expected a publish, got ${first.status}`)
  }
  expect(
    await uploadMedia(owner, bucket, {
      ...NEW_PICTURE,
      replacesMediaId: mediaId,
    }),
  ).toEqual({ kind: 'recorded', mediaId })
  return { owner, bucket, mediaId, firstReleaseId: first.releaseId }
}

describe('a replaced file is a change of its own', () => {
  test('Pubblica lists it with both files; the site keeps the old one till it is published', async () => {
    const { owner, mediaId } = await publishThenReplace()

    expect(await listMedia(owner)).toMatchObject([
      {
        mediaId,
        fileName: 'og-review-agenti-2.png',
        alts: [{ locale: 'it', alt: 'Copertina della nota.' }],
      },
    ])
    expect(await pendingMedia(owner)).toMatchObject([
      {
        mediaId,
        fileName: 'og-review-agenti-2.png',
        objectKey: NEW_KEY,
        from: { bytes: 88_000, widthPx: 1200, heightPx: 630 },
        to: { bytes: 91_000, widthPx: 1200, heightPx: 630 },
      },
    ])
    expect(
      (await owner.query(api.overview.getMenuCounts, {})).pendingCount,
    ).toBe(1)
    expect(await figureSource(owner)).toContain('/og-review-agenti.png')

    // Another change goes out without it: the file stays a draft.
    const { revision } = await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: { locale: 'it', content: { summary: 'Un’altra sintesi.' } },
    })
    await publish(owner, { revision })
    expect(await figureSource(owner)).toContain('/og-review-agenti.png')
    expect(await pendingMedia(owner)).toHaveLength(1)

    // Published alone.
    expect(
      await publish(owner, { media: [{ mediaId, objectKey: NEW_KEY }] }),
    ).toMatchObject({ status: 'published' })
    expect(await figureSource(owner)).toContain('/og-review-agenti-2.png')
    expect(await pendingMedia(owner)).toEqual([])
  })

  test('a file replaced again after the review makes the publish stale', async () => {
    const { owner, bucket, mediaId } = await publishThenReplace()
    await uploadMedia(owner, bucket, {
      ...NEW_PICTURE,
      requestId: '4b8c1d2e-3f4a-4b5c-8d6e-7f8a9b0c1d2e',
      replacesMediaId: mediaId,
    })

    expect(
      await publish(owner, { media: [{ mediaId, objectKey: NEW_KEY }] }),
    ).toMatchObject({ status: 'stale' })
    expect(await figureSource(owner)).toContain('/og-review-agenti.png')
  })

  test('a scheduled release swaps the file when it comes due', async () => {
    const { owner, mediaId } = await publishThenReplace()

    expect(
      await publish(owner, {
        media: [{ mediaId, objectKey: NEW_KEY }],
        scheduledAt: Date.now() + ONE_DAY_MS,
      }),
    ).toMatchObject({ status: 'scheduled' })
    expect(await figureSource(owner)).toContain('/og-review-agenti.png')

    vi.advanceTimersByTime(ONE_DAY_MS + 1)
    await owner.finishAllScheduledFunctions(vi.runAllTimers)
    expect(await figureSource(owner)).toContain('/og-review-agenti-2.png')
    expect(await pendingMedia(owner)).toEqual([])
  })

  test('the same media twice in one publish is refused', async () => {
    const { owner, mediaId } = await publishThenReplace()
    const file = { mediaId, objectKey: NEW_KEY }

    await expect(publish(owner, { media: [file, file] })).rejects.toThrow(
      /more than once/,
    )
  })
})

describe('a file chosen, then changed before it goes out', () => {
  test('a scheduled file fails its release when a newer one went live since', async () => {
    const { owner, bucket, mediaId } = await publishThenReplace()
    const scheduled = await publish(owner, {
      media: [{ mediaId, objectKey: NEW_KEY }],
      scheduledAt: Date.now() + ONE_DAY_MS,
    })
    if (scheduled.status !== 'scheduled') {
      throw new Error(`Expected a schedule, got ${scheduled.status}`)
    }
    await uploadMedia(owner, bucket, {
      ...NEW_PICTURE,
      requestId: THIRD_REQUEST_ID,
      replacesMediaId: mediaId,
    })
    expect(
      await publish(owner, { media: [{ mediaId, objectKey: THIRD_KEY }] }),
    ).toMatchObject({ status: 'published' })

    await comeDue(owner)

    // Newer content wins, as with a document: the whole release fails.
    expect(await figureSource(owner)).toContain(`/${THIRD_REQUEST_ID}/`)
    expect(await pendingMedia(owner)).toEqual([])
    expect(
      await owner.run((ctx) => ctx.db.get(scheduled.releaseId)),
    ).toMatchObject({
      status: 'failed',
      failure: { kind: 'conflict', mediaIds: [mediaId] },
    })
    // The file only it named leaves storage.
    expect(bucket.hasObject(NEW_KEY)).toBe(false)
    // Attività says so, as for a document in conflict.
    expect(await failureActivity(owner)).toEqual({
      kind: 'schedule-failed',
      releaseId: scheduled.releaseId,
      reason: 'conflict',
    })
  })

  test('the same file published by hand fails its scheduled release, documents included', async () => {
    const { owner, bucket, mediaId } = await publishThenReplace()
    const { revision } = await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: {
        locale: 'it',
        content: { summary: 'Sintesi programmata.' },
      },
    })
    const scheduled = await publish(owner, {
      revision,
      media: [{ mediaId, objectKey: NEW_KEY }],
      scheduledAt: Date.now() + ONE_DAY_MS,
    })
    if (scheduled.status !== 'scheduled') {
      throw new Error(`Expected a schedule, got ${scheduled.status}`)
    }
    await publish(owner, { media: [{ mediaId, objectKey: NEW_KEY }] })

    await comeDue(owner)

    expect(
      await owner.run((ctx) => ctx.db.get(scheduled.releaseId)),
    ).toMatchObject({
      status: 'failed',
      failure: { kind: 'conflict', mediaIds: [mediaId] },
    })
    const live = await owner.query(api.notes.getPublished, {
      slug: 'con-figura',
    })
    // The note keeps what was live: the schedule took nothing out.
    expect(JSON.stringify(live?.translations[0]?.summary)).toContain(
      'Una nota con una figura.',
    )
    // The failure frees what the release named, but the file is live now.
    expect(bucket.hasObject(NEW_KEY)).toBe(true)
  })
})

describe('a media gone from Media before its release comes due', () => {
  test('a failed release is listed at the time it was scheduled for, even if it ran late', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await uploadMedia(owner, bucket, {
      ...NEW_PICTURE,
      replacesMediaId: mediaId,
    })
    const scheduledAt = Date.now() + ONE_DAY_MS
    const scheduled = await publish(owner, {
      media: [{ mediaId, objectKey: NEW_KEY }],
      scheduledAt,
    })
    if (scheduled.status !== 'scheduled') {
      throw new Error(`Expected a schedule, got ${scheduled.status}`)
    }
    await owner.mutation(api.media.deleteMedia, { mediaId })
    await comeDue(owner)
    // The job ran an hour late, say after an outage.
    await owner.run((ctx) =>
      ctx.db.patch(scheduled.releaseId, { failedAt: scheduledAt + 3_600_000 }),
    )

    const releases = await owner.query(api.publishing.listReleases, {})
    expect(
      releases.find((release) => release.releaseId === scheduled.releaseId),
    ).toMatchObject({ status: 'failed', at: scheduledAt })
  })

  test('a media in the Cestino fails its scheduled release, and comes back with the file it waited with', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await uploadMedia(owner, bucket, {
      ...NEW_PICTURE,
      replacesMediaId: mediaId,
    })
    const scheduled = await publish(owner, {
      media: [{ mediaId, objectKey: NEW_KEY }],
      scheduledAt: Date.now() + ONE_DAY_MS,
    })
    if (scheduled.status !== 'scheduled') {
      throw new Error(`Expected a schedule, got ${scheduled.status}`)
    }
    await owner.mutation(api.media.deleteMedia, { mediaId })

    await comeDue(owner)
    await owner.mutation(api.media.restoreMedia, { mediaId })

    // Nothing newer went live: the Cestino is the reason, and says so.
    expect(
      await owner.run((ctx) => ctx.db.get(scheduled.releaseId)),
    ).toMatchObject({
      status: 'failed',
      failure: { kind: 'trash', mediaIds: [mediaId] },
    })
    expect(await failureActivity(owner)).toEqual({
      kind: 'schedule-failed',
      releaseId: scheduled.releaseId,
      reason: 'trash',
    })

    expect(await pendingMedia(owner)).toMatchObject([
      { mediaId, objectKey: NEW_KEY, from: { bytes: 88_000 } },
    ])
  })

  test('«Elimina per sempre» refuses a media a scheduled release swaps', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await uploadMedia(owner, bucket, {
      ...NEW_PICTURE,
      replacesMediaId: mediaId,
    })
    await publish(owner, {
      media: [{ mediaId, objectKey: NEW_KEY }],
      scheduledAt: Date.now() + ONE_DAY_MS,
    })
    await owner.mutation(api.media.deleteMedia, { mediaId })

    expect(
      await owner.mutation(api.media.deleteMediaForever, { mediaId }),
    ).toEqual({ kind: 'in-history' })
  })
})

describe('taking a document out of a scheduled release', () => {
  test('a release that still swaps a file stays, and swaps it when due', async () => {
    const { owner, mediaId } = await publishThenReplace()
    const { revision } = await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: { locale: 'it', content: { summary: 'Più tardi.' } },
    })
    await publish(owner, {
      revision,
      media: [{ mediaId, objectKey: NEW_KEY }],
      scheduledAt: Date.now() + ONE_DAY_MS,
    })

    expect(
      await owner.mutation(api.notes.cancelSchedule, { key: 'figure-note' }),
    ).toEqual({ kind: 'cancelled' })
    await comeDue(owner)

    expect(await figureSource(owner)).toContain('/og-review-agenti-2.png')
  })

  test('a release left with nothing is dropped', async () => {
    const { owner } = await publishThenReplace()
    const { revision } = await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: { locale: 'it', content: { summary: 'Più tardi.' } },
    })
    const scheduled = await publish(owner, {
      revision,
      scheduledAt: Date.now() + ONE_DAY_MS,
    })
    if (scheduled.status !== 'scheduled') {
      throw new Error(`Expected a schedule, got ${scheduled.status}`)
    }

    await owner.mutation(api.notes.cancelSchedule, { key: 'figure-note' })

    expect(await owner.run((ctx) => ctx.db.get(scheduled.releaseId))).toBeNull()
  })
})

describe('a release keeps the file it made live', () => {
  test('going back to the release before the replace shows the old file, which stayed in storage', async () => {
    const { owner, bucket, mediaId, firstReleaseId } =
      await publishThenReplace()
    await publish(owner, { media: [{ mediaId, objectKey: NEW_KEY }] })
    await owner.finishAllScheduledFunctions(vi.runAllTimers)
    expect(bucket.hasObject(OLD_KEY)).toBe(true)

    await rollback(owner, firstReleaseId)

    expect(await figureSource(owner)).toContain('/og-review-agenti.png')
    // As with documents, the draft is untouched: the new file waits again.
    expect(await pendingMedia(owner)).toMatchObject([
      { mediaId, objectKey: NEW_KEY },
    ])
    expect(bucket.hasObject(NEW_KEY)).toBe(true)
  })

  test('going back, then forward again, leaves no file waiting that is already live', async () => {
    const { owner, mediaId, firstReleaseId } = await publishThenReplace()
    const second = await publish(owner, {
      media: [{ mediaId, objectKey: NEW_KEY }],
    })
    if (second.status !== 'published') {
      throw new Error(`Expected a publish, got ${second.status}`)
    }

    await rollback(owner, firstReleaseId)
    await rollback(owner, second.releaseId)

    expect(await figureSource(owner)).toContain('/og-review-agenti-2.png')
    expect(await pendingMedia(owner)).toEqual([])
  })
})

describe('storage keeps a file while something names it', () => {
  test('a scheduled release that fails lets go of a file nothing else uses', async () => {
    const { owner, bucket, mediaId } = await publishThenReplace()
    const { revision } = await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: { locale: 'it', content: { summary: 'Più tardi.' } },
    })
    expect(
      await publish(owner, {
        revision,
        media: [{ mediaId, objectKey: NEW_KEY }],
        scheduledAt: Date.now() + ONE_DAY_MS,
      }),
    ).toMatchObject({ status: 'scheduled' })
    // The note goes live before it comes due, and the file is replaced again.
    const { revision: now } = await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: { locale: 'it', content: { summary: 'Subito.' } },
    })
    await publish(owner, { revision: now })
    await uploadMedia(owner, bucket, {
      ...NEW_PICTURE,
      requestId: '4b8c1d2e-3f4a-4b5c-8d6e-7f8a9b0c1d2e',
      replacesMediaId: mediaId,
    })
    // Only what is due now: the release itself waits a day.
    vi.advanceTimersByTime(1)
    await owner.finishInProgressScheduledFunctions()
    expect(bucket.hasObject(NEW_KEY)).toBe(true)

    vi.advanceTimersByTime(ONE_DAY_MS + 1)
    await owner.finishAllScheduledFunctions(vi.runAllTimers)

    expect(bucket.hasObject(NEW_KEY)).toBe(false)
    expect(await figureSource(owner)).toContain('/og-review-agenti.png')
  })

  test('a file replaced before it was ever published leaves storage', async () => {
    const { owner, bucket, mediaId } = await publishThenReplace()
    await uploadMedia(owner, bucket, {
      ...NEW_PICTURE,
      requestId: '4b8c1d2e-3f4a-4b5c-8d6e-7f8a9b0c1d2e',
      replacesMediaId: mediaId,
    })
    await owner.finishAllScheduledFunctions(vi.runAllTimers)

    expect(bucket.hasObject(NEW_KEY)).toBe(false)
    expect(bucket.hasObject(OLD_KEY)).toBe(true)
  })

  test('«Elimina per sempre» refuses a media a release in Cronologia shows', async () => {
    const { owner, bucket } = await createConfiguredOwner()
    const mediaId = await uploadRecorded(owner, bucket)
    await owner.mutation(api.media.saveAlt, {
      mediaId,
      locale: 'it',
      alt: 'Copertina della nota.',
    })
    const { revision } = await saveNoteWithFigure(owner, mediaId)
    expect(await publish(owner, { revision })).toMatchObject({
      status: 'published',
    })
    // The note stops showing it, and that goes live too.
    const { revision: next } = await owner.mutation(api.notes.saveDraft, {
      key: 'figure-note',
      localeEdit: { locale: 'it', content: { body: 'Testo.' } },
    })
    await publish(owner, { revision: next })
    expect(await owner.mutation(api.media.deleteMedia, { mediaId })).toEqual({
      kind: 'deleted',
    })

    expect(
      await owner.mutation(api.media.deleteMediaForever, { mediaId }),
    ).toEqual({ kind: 'in-history' })
    await owner.finishAllScheduledFunctions(vi.runAllTimers)
    expect(bucket.hasObject(OLD_KEY)).toBe(true)
    expect(await owner.query(api.media.listDeletedMedia, {})).toMatchObject([
      { mediaId },
    ])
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
