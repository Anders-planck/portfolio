import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import {
  createOwnerBackend,
  saveWrittenProfile,
  type SignedInBackend,
} from './owner.fixture'

const SALT = 'a-test-salt-that-is-at-least-thirty-two-bytes'

beforeEach(() => {
  vi.stubEnv('RESERVED_TERMS_SALT', SALT)
})

afterEach(() => {
  vi.unstubAllEnvs()
})

async function saveSubtitle(backend: SignedInBackend, subtitle: string) {
  return backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'profile',
      key: 'main',
      localeEdit: { locale: 'it', content: { subtitle } },
    },
  })
}

describe('overview', () => {
  test('a fresh site has no release, no drafts and nothing failing', async () => {
    const backend = await createOwnerBackend()

    expect(await backend.query(api.overview.getOverview, {})).toMatchObject({
      lastRelease: { kind: 'none' },
      scheduled: { count: 0, nextAt: null },
      drafts: { total: 0, newCount: 0, listed: [] },
      draftChecks: { blockCount: 0, warnCount: 0 },
      liveViolations: [],
      ai: {
        isConfigured: false,
        pendingCount: 0,
        spentUsd: 0,
        requestCount: 0,
      },
    })
  })

  test('it counts the drafts waiting and their blocking checks', async () => {
    const backend = await createOwnerBackend()
    await saveSubtitle(backend, 'Ho fatto 300 cose')

    const overview = await backend.query(api.overview.getOverview, {})

    expect(overview.drafts).toMatchObject({ total: 1, newCount: 1 })
    expect(overview.draftChecks.blockCount).toBeGreaterThan(0)
  })

  test('it names the last release and flags live content that fails a rule now', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    const { revision } = await saveSubtitle(backend, 'Fatto con Quuxbrand')
    await backend.mutation(api.content.publish, {
      selection: [{ collection: 'profile', key: 'main', revision }],
      note: 'Prima',
      requestId: crypto.randomUUID(),
    })

    await backend.mutation(api.rules.addTerm, { term: 'Quuxbrand' })

    const overview = await backend.query(api.overview.getOverview, {})
    expect(overview.lastRelease).toMatchObject({
      kind: 'release',
      note: 'Prima',
      isRollback: false,
    })
    expect(overview.drafts.total).toBe(0)
    expect(overview.liveViolations).toEqual([
      expect.objectContaining({ rule: 'reserved-term', key: 'main' }),
    ])
  })
})

describe('counts of checks', () => {
  test('Panoramica counts the checks as Controlli lists them, one per field', async () => {
    const backend = await createOwnerBackend()
    await saveSubtitle(backend, 'Lungo my0s4lm2')

    const rows = await backend.query(api.content.getDraftFindings, {
      collection: 'profile',
      key: 'main',
    })
    const overview = await backend.query(api.overview.getOverview, {})

    expect(
      rows.filter(
        ({ rule, field }) => rule === 'free-numeral' && field === 'subtitle',
      ),
    ).toHaveLength(1)
    expect(overview.draftChecks.blockCount).toBe(
      rows.filter(({ severity }) => severity === 'block').length,
    )
  })
})

describe('menu counts', () => {
  test('the menu counts projects, notes and the drafts waiting', async () => {
    const backend = await createOwnerBackend()
    expect(await backend.query(api.overview.getMenuCounts, {})).toEqual({
      projectCount: 0,
      noteCount: 0,
      pendingCount: 0,
    })

    await saveSubtitle(backend, 'Un sottotitolo')

    expect(await backend.query(api.overview.getMenuCounts, {})).toEqual({
      projectCount: 0,
      noteCount: 0,
      pendingCount: 1,
    })
  })

  test('each listed draft says whether a rule blocks it', async () => {
    const backend = await createOwnerBackend()
    await saveSubtitle(backend, 'Ho fatto 300 cose')

    const overview = await backend.query(api.overview.getOverview, {})

    expect(overview.drafts.listed).toEqual([
      expect.objectContaining({
        collection: 'profile',
        blockingRule: expect.any(String) as string,
      }),
    ])
  })
})
