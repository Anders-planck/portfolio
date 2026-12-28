import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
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
