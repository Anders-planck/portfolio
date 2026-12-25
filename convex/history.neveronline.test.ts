import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import {
  createAuthBackend,
  saveWrittenProfile,
  type SignedInBackend,
  signInAsOwner,
} from './owner.fixture'

/**
 * A scheduled publish that failed froze versions that never went online
 * (P-D5): Cronologia says so instead of listing them as published.
 */

const ONE_DAY_MS = 24 * 60 * 60 * 1000

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

async function publishSubtitle(
  backend: SignedInBackend,
  subtitle: string,
  scheduledAt?: number,
) {
  const { revision } = await backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'profile',
      key: 'main',
      localeEdit: { locale: 'it', content: { subtitle } },
    },
  })
  await backend.mutation(api.content.publish, {
    selection: [{ collection: 'profile', key: 'main', revision }],
    note: subtitle,
    requestId: crypto.randomUUID(),
    ...(scheduledAt !== undefined && { scheduledAt }),
  })
}

test('the version of a scheduled publish that failed is listed as never online', async () => {
  const root = createAuthBackend()
  const backend = await signInAsOwner(root)
  await saveWrittenProfile(backend)
  await publishSubtitle(backend, 'Prima')
  await publishSubtitle(backend, 'Domani', Date.now() + ONE_DAY_MS)
  // A newer publish goes live first: the scheduled one fails when due.
  await publishSubtitle(backend, 'Subito')
  vi.advanceTimersByTime(ONE_DAY_MS)
  await root.finishInProgressScheduledFunctions()

  const { versions } = await backend.query(api.history.listVersions, {
    collection: 'profile',
    key: 'main',
  })

  expect(versions.map(({ kind, note }) => ({ kind, note }))).toEqual([
    { kind: 'published', note: 'Subito' },
    { kind: 'never-online', note: null },
    { kind: 'published', note: 'Prima' },
    { kind: 'initial', note: null },
  ])
})
