import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import {
  createAuthBackend,
  createOwnerBackend,
  saveWrittenProfile,
  type SignedInBackend,
  signInAsOwner,
} from './owner.fixture'
import { publishSeed } from './seed.fixture'

// Synthetic salt and term: real reserved terms never appear in the repo.
const SALT = 'a-test-salt-that-is-at-least-thirty-two-bytes'
const TERM = 'Quuxbrand'

beforeEach(() => {
  vi.stubEnv('RESERVED_TERMS_SALT', SALT)
})

afterEach(() => {
  vi.unstubAllEnvs()
})

function saveSubtitle(
  backend: SignedInBackend,
  subtitle: string,
  locale = 'it',
) {
  return backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'profile',
      key: 'main',
      localeEdit: {
        locale: locale === 'en' ? 'en' : 'it',
        content: { subtitle },
      },
    },
  })
}

async function publishSubtitle(backend: SignedInBackend, subtitle: string) {
  const { revision } = await saveSubtitle(backend, subtitle)
  const outcome = await backend.mutation(api.content.publish, {
    selection: [{ collection: 'profile', key: 'main', revision }],
    note: `Nota ${subtitle}`,
    requestId: crypto.randomUUID(),
  })
  if (outcome.status !== 'published') {
    throw new Error(`Expected published, got ${outcome.status}`)
  }
  return outcome.releaseId
}

describe('pending changes', () => {
  test('a draft never published is new, with each written field as a change', async () => {
    const backend = await createOwnerBackend()
    const { revision } = await saveSubtitle(backend, 'Ciao')

    const pending = await backend.query(api.publishing.getPendingChanges, {})

    expect(
      pending.documents.map((document) => ({
        collection: document.collection,
        key: document.key,
        revision: document.revision,
        change: document.change,
      })),
    ).toEqual([{ collection: 'profile', key: 'main', revision, change: 'new' }])
    expect(pending.documents[0]?.changes).toContainEqual({
      field: 'subtitle',
      locale: 'it',
      before: null,
      after: 'Ciao',
    })
  })

  test('after a publish nothing is pending, and an edit shows as a field change', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await publishSubtitle(backend, 'Ciao')
    expect(
      (await backend.query(api.publishing.getPendingChanges, {})).documents,
    ).toEqual([])

    await saveSubtitle(backend, 'Salve')

    const { documents } = await backend.query(
      api.publishing.getPendingChanges,
      {},
    )
    expect(documents).toEqual([
      expect.objectContaining({
        change: 'edited',
        changes: [
          { field: 'subtitle', locale: 'it', before: 'Ciao', after: 'Salve' },
        ],
      }),
    ])
  })

  test('an emptied text shows as the live text taken away', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await publishSubtitle(backend, 'Ciao')

    await saveSubtitle(backend, '')

    const { documents } = await backend.query(
      api.publishing.getPendingChanges,
      {},
    )
    expect(documents).toEqual([
      expect.objectContaining({
        changes: [
          { field: 'subtitle', locale: 'it', before: 'Ciao', after: null },
        ],
      }),
    ])
  })

  test('the rules of the pending drafts come with them', async () => {
    const backend = await createOwnerBackend()
    await saveSubtitle(backend, 'In 2025 ho fatto 300 cose')

    const { findings } = await backend.query(
      api.publishing.getPendingChanges,
      {},
    )

    expect(
      findings.map(({ rule, severity }) => `${rule}:${severity}`),
    ).toContain('free-numeral:block')
  })
})

describe('releases and rollback', () => {
  test('the release list marks the current release and holds the note and documents', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    const first = await publishSubtitle(backend, 'Uno')
    const second = await publishSubtitle(backend, 'Due')

    const releases = await backend.query(api.publishing.listReleases, {})

    expect(
      releases.map(({ releaseId, isCurrent }) => [releaseId, isCurrent]),
    ).toEqual([
      [second, true],
      [first, false],
    ])
    expect(releases[0]).toMatchObject({
      kind: 'publish',
      status: 'published',
      note: 'Nota Due',
      documents: [{ collection: 'profile', key: 'main' }],
    })
  })

  test('the rollback preview says which documents go back or offline', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    const first = await publishSubtitle(backend, 'Uno')
    await publishSubtitle(backend, 'Due')

    expect(
      await backend.query(api.publishing.getRollbackPreview, {
        releaseId: first,
      }),
    ).toEqual({
      kind: 'effects',
      effects: [
        {
          collection: 'profile',
          key: 'main',
          effect: 'restored',
          title: 'Anders Planck',
        },
      ],
    })
  })

  test('a rollback is listed as its own release and does not re-run the rules', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    const first = await publishSubtitle(backend, `Fatto con ${TERM}`)
    await publishSubtitle(backend, 'Pulito')
    await backend.mutation(api.rules.addTerm, { term: TERM })

    await backend.mutation(api.content.rollback, {
      releaseId: first,
      requestId: crypto.randomUUID(),
    })

    const [latest] = await backend.query(api.publishing.listReleases, {})
    expect(latest).toMatchObject({
      kind: 'rollback',
      status: 'published',
      restoredReleaseId: first,
      isCurrent: true,
    })
    // Rollback went through; the live violation is surfaced instead.
    expect(await backend.query(api.rules.listLiveViolations, {})).toEqual([
      expect.objectContaining({ rule: 'reserved-term', collection: 'profile' }),
    ])
  })

  test('a release that is not published cannot be rolled back to', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    const { revision } = await saveSubtitle(backend, 'Domani')
    const outcome = await backend.mutation(api.content.publish, {
      selection: [{ collection: 'profile', key: 'main', revision }],
      note: '',
      requestId: crypto.randomUUID(),
      scheduledAt: Date.now() + 24 * 60 * 60 * 1000,
    })
    if (outcome.status !== 'scheduled') {
      throw new Error('Expected a scheduled release')
    }

    expect(
      await backend.query(api.publishing.getRollbackPreview, {
        releaseId: outcome.releaseId,
      }),
    ).toEqual({ kind: 'not-rollbackable' })
    const releases = await backend.query(api.publishing.listReleases, {})
    expect(releases[0]).toMatchObject({ status: 'scheduled', isCurrent: false })
  })
})

describe('the current release is the one that went live last', () => {
  const ONE_DAY_MS = 24 * 60 * 60 * 1000

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  test('a release scheduled first but applied after a later one is the current one', async () => {
    const root = createAuthBackend()
    const backend = await signInAsOwner(root)
    await publishSeed(backend)
    const profile = await saveSubtitle(backend, 'Domani')
    const scheduled = await backend.mutation(api.content.publish, {
      selection: [
        { collection: 'profile', key: 'main', revision: profile.revision },
      ],
      note: '',
      requestId: crypto.randomUUID(),
      scheduledAt: Date.now() + ONE_DAY_MS,
    })
    const scene = await backend.mutation(api.content.saveDraft, {
      edit: { collection: 'scene', key: 'home', fields: { size: 'large' } },
    })
    const immediate = await backend.mutation(api.content.publish, {
      selection: [
        { collection: 'scene', key: 'home', revision: scene.revision },
      ],
      note: '',
      requestId: crypto.randomUUID(),
    })
    if (scheduled.status !== 'scheduled' || immediate.status !== 'published') {
      throw new Error(JSON.stringify([scheduled, immediate]))
    }

    vi.advanceTimersByTime(ONE_DAY_MS)
    await root.finishInProgressScheduledFunctions()

    const releases = await backend.query(api.publishing.listReleases, {})
    expect(
      releases
        .filter(({ releaseId }) =>
          [immediate.releaseId, scheduled.releaseId].includes(releaseId),
        )
        .map(({ releaseId, isCurrent }) => [releaseId, isCurrent]),
    ).toEqual([
      [immediate.releaseId, false],
      [scheduled.releaseId, true],
    ])
    const overview = await backend.query(api.overview.getOverview, {})
    expect(overview.lastRelease).toMatchObject({
      kind: 'release',
      releaseId: scheduled.releaseId,
    })
  })
})
