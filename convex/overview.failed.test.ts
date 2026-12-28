import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import { SEED_PROFILE } from './model/content/seed'
import {
  createAuthBackend,
  saveWrittenProfile,
  type SignedInBackend,
  signInAsOwner,
} from './owner.fixture'

const SALT = 'a-test-salt-that-is-at-least-thirty-two-bytes'
const ONE_DAY_MS = 24 * 60 * 60 * 1000

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubEnv('RESERVED_TERMS_SALT', SALT)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

function saveSubtitle(backend: SignedInBackend, subtitle: string) {
  return backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'profile',
      key: 'main',
      localeEdit: { locale: 'it', content: { subtitle } },
    },
  })
}

function publishProfile(
  backend: SignedInBackend,
  revision: number,
  scheduledAt?: number,
) {
  return backend.mutation(api.content.publish, {
    selection: [{ collection: 'profile', key: 'main', revision }],
    note: '',
    requestId: crypto.randomUUID(),
    ...(scheduledAt === undefined ? {} : { scheduledAt }),
  })
}

async function readFailedSchedules(backend: SignedInBackend) {
  const overview = await backend.query(api.overview.getOverview, {})
  return overview.failedSchedules
}

test('a scheduled release that failed shows until something goes online after it was due', async () => {
  const root = createAuthBackend()
  const backend = await signInAsOwner(root)
  const { revision } = await saveWrittenProfile(backend)
  const dueAt = Date.now() + ONE_DAY_MS
  const scheduled = await publishProfile(backend, revision, dueAt)
  // A later publish of the same document wins: the scheduled one fails.
  const newer = await saveSubtitle(backend, 'Più nuova')
  await publishProfile(backend, newer.revision)
  vi.advanceTimersByTime(ONE_DAY_MS)
  await root.finishInProgressScheduledFunctions()

  expect(await readFailedSchedules(backend)).toEqual([
    {
      releaseId: scheduled.status === 'scheduled' ? scheduled.releaseId : null,
      at: dueAt,
      failure: 'conflict',
      documents: [expect.objectContaining({ collection: 'profile' })],
    },
  ])

  const after = await saveSubtitle(backend, 'Ancora più nuova')
  await publishProfile(backend, after.revision)

  expect(await readFailedSchedules(backend)).toEqual([])
})

async function recordCount(backend: SignedInBackend) {
  await backend.mutation(api.metrics.recordManualCount, {
    key: 'test-files',
    value: 750,
    countedAt: Date.now(),
    evidence: 'Conteggio dei file *.test.ts nel repository',
  })
}

/** A second written Profile document: publishing it moves the site on. */
function saveOtherProfile(backend: SignedInBackend) {
  const { localeEdit } = SEED_PROFILE
  return backend.mutation(api.content.saveDraft, {
    edit: {
      ...SEED_PROFILE,
      key: 'other',
      localeEdit: {
        ...localeEdit,
        content: { ...localeEdit.content, stats: [] },
      },
    },
  })
}

test('a release the checks stopped stays until its own document goes online after it was due', async () => {
  const root = createAuthBackend()
  const backend = await signInAsOwner(root)
  await saveWrittenProfile(backend)
  await backend.mutation(api.metrics.createMetric, {
    key: 'test-files',
    label: 'file di test',
    unit: 'file di test',
    format: 'at-least',
    source: { kind: 'manual' },
  })
  await recordCount(backend)
  const cited = await saveSubtitle(backend, 'Ho scritto {{m:test-files}} test')
  await publishProfile(backend, cited.revision, Date.now() + ONE_DAY_MS)
  // The source loses its value before the release is due: the checks stop it.
  await backend.run(async (ctx) => {
    for (const reading of await ctx.db.query('metricReadings').take(10)) {
      await ctx.db.delete(reading._id)
    }
  })
  vi.advanceTimersByTime(ONE_DAY_MS)
  await root.finishInProgressScheduledFunctions()
  expect(await readFailedSchedules(backend)).toMatchObject([
    { failure: 'rules' },
  ])

  const other = await saveOtherProfile(backend)
  await backend.mutation(api.content.publish, {
    selection: [
      { collection: 'profile', key: 'other', revision: other.revision },
    ],
    note: '',
    requestId: crypto.randomUUID(),
  })

  expect(await readFailedSchedules(backend)).toMatchObject([
    { failure: 'rules' },
  ])

  await recordCount(backend)
  await publishProfile(backend, cited.revision)

  expect(await readFailedSchedules(backend)).toEqual([])
})

test('a release the checks stopped goes once its document is in the Cestino', async () => {
  const root = createAuthBackend()
  const backend = await signInAsOwner(root)
  await backend.mutation(api.metrics.createMetric, {
    key: 'test-files',
    label: 'file di test',
    unit: 'file di test',
    format: 'at-least',
    source: { kind: 'manual' },
  })
  await recordCount(backend)
  const key = crypto.randomUUID()
  await backend.mutation(api.notes.createNote, { key })
  const { revision } = await backend.mutation(api.notes.saveDraft, {
    key,
    fields: { slug: 'nota', topic: 'ai' },
    localeEdit: {
      locale: 'it',
      content: {
        title: 'Nota',
        summary: 'Una sintesi.',
        body: 'Ho scritto {{m:test-files}} test.',
      },
    },
  })
  await backend.mutation(api.content.publish, {
    selection: [{ collection: 'note', key, revision }],
    note: '',
    requestId: crypto.randomUUID(),
    scheduledAt: Date.now() + ONE_DAY_MS,
  })
  await backend.run(async (ctx) => {
    for (const reading of await ctx.db.query('metricReadings').take(10)) {
      await ctx.db.delete(reading._id)
    }
  })
  vi.advanceTimersByTime(ONE_DAY_MS)
  await root.finishInProgressScheduledFunctions()
  expect(await readFailedSchedules(backend)).toMatchObject([
    { failure: 'rules' },
  ])

  await backend.mutation(api.notes.deleteNote, { key })

  expect(await readFailedSchedules(backend)).toEqual([])
})
