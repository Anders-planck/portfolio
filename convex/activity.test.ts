import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import {
  createAuthBackend,
  createOwnerBackend,
  saveWrittenProfile,
  type SignedInBackend,
  signInAsOwner,
} from './owner.fixture'

const SALT = 'a-test-salt-that-is-at-least-thirty-two-bytes'

beforeEach(() => {
  vi.stubEnv('RESERVED_TERMS_SALT', SALT)
})

afterEach(() => {
  vi.unstubAllEnvs()
})

function fail(): never {
  throw new Error('Expected a trashed draft')
}

async function publishSubtitle(
  backend: SignedInBackend,
  subtitle: string,
  requestId = crypto.randomUUID(),
) {
  const { revision } = await backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'profile',
      key: 'main',
      localeEdit: { locale: 'it', content: { subtitle } },
    },
  })
  return backend.mutation(api.content.publish, {
    selection: [{ collection: 'profile', key: 'main', revision }],
    note: '',
    requestId,
  })
}

async function listKinds(backend: SignedInBackend) {
  const rows = await backend.query(api.activity.listActivity, {})
  return rows.map(({ entry }) => entry.kind)
}

describe('the name an activity row shows', () => {
  test('a project never published keeps its title once deleted and restored', async () => {
    const backend = await createOwnerBackend()
    const titles = async () =>
      (await backend.query(api.activity.listActivity, {})).map(
        ({ title }) => title,
      )
    await backend.mutation(api.projects.createProject, { key: 'p-1' })
    await backend.mutation(api.content.saveDraft, {
      edit: {
        collection: 'project',
        key: 'p-1',
        localeEdit: { locale: 'it', content: { title: 'Da buttare' } },
      },
    })

    await backend.mutation(api.projects.deleteProject, { key: 'p-1' })

    expect(await titles()).toEqual(['Da buttare'])

    const [trashed] = await backend.query(api.trash.listTrash, {})
    if (trashed === undefined) {
      throw new Error('Expected a trashed draft')
    }
    await backend.mutation(api.trash.restore, { trashId: trashed.trashId })

    expect(await titles()).toEqual(['Da buttare', 'Da buttare'])
  })

  test('a note deleted for good is logged under the name it had', async () => {
    const backend = await createOwnerBackend()
    await backend.mutation(api.notes.createNote, { key: 'appunto-1' })
    await backend.mutation(api.notes.saveDraft, {
      key: 'appunto-1',
      localeEdit: { locale: 'it', content: { title: 'Appunto' } },
    })
    await backend.mutation(api.notes.deleteNote, { key: 'appunto-1' })
    const [trashed] = await backend.query(api.trash.listTrash, {})
    if (trashed === undefined) {
      throw new Error('Expected a trashed draft')
    }

    await backend.mutation(api.trash.deleteForever, {
      trashId: trashed.trashId,
    })

    const [forever] = await backend.query(api.activity.listActivity, {})
    expect(forever).toMatchObject({
      entry: { kind: 'deleted-forever', collection: 'note', key: 'appunto-1' },
      title: 'Appunto',
    })
  })

  test('a step is logged when deleted, restored and deleted for good', async () => {
    const backend = await createOwnerBackend()
    await backend.mutation(internal.seed.publishSeedContent, {})

    await backend.mutation(api.percorso.deleteMilestone, {
      key: 'progetti-miei',
    })
    const [first] = await backend.query(api.trash.listTrash, {})
    await backend.mutation(api.trash.restore, {
      trashId: first?.trashId ?? fail(),
    })
    await backend.mutation(api.percorso.deleteMilestone, {
      key: 'progetti-miei',
    })
    const [second] = await backend.query(api.trash.listTrash, {})
    await backend.mutation(api.trash.deleteForever, {
      trashId: second?.trashId ?? fail(),
    })

    expect((await listKinds(backend)).slice(0, 4)).toEqual([
      'deleted-forever',
      'moved-to-trash',
      'restored-from-trash',
      'moved-to-trash',
    ])
  })

  test('a published document is logged under the name its draft has now', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await publishSubtitle(backend, 'Uno')
    const { versions } = await backend.query(api.history.listVersions, {
      collection: 'profile',
      key: 'main',
    })
    const [version] = versions
    if (version === undefined) {
      throw new Error('Expected a version')
    }
    await backend.mutation(api.history.restore, {
      versionId: version.versionId,
    })
    await backend.mutation(api.content.saveDraft, {
      edit: {
        collection: 'profile',
        key: 'main',
        fields: { name: 'Nome nuovo' },
      },
    })

    const [restored] = await backend.query(api.activity.listActivity, {})

    expect(restored?.title).toBe('Nome nuovo')
    await backend.mutation(api.content.saveDraft, {
      edit: { collection: 'profile', key: 'main', fields: { name: '' } },
    })
    const [unnamed] = await backend.query(api.activity.listActivity, {})
    expect(unnamed?.title).toBe('Profilo senza nome')
  })
})

describe('activity log', () => {
  test('a publish and a rollback are logged, newest first', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    const first = await publishSubtitle(backend, 'Uno')
    if (first.status !== 'published') {
      throw new Error('Expected published')
    }
    await publishSubtitle(backend, 'Due')

    await backend.mutation(api.content.rollback, {
      releaseId: first.releaseId,
      requestId: crypto.randomUUID(),
    })

    expect(await listKinds(backend)).toEqual([
      'rolled-back',
      'published',
      'published',
    ])
  })

  test('an event on a document says what the CMS calls it', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await publishSubtitle(backend, 'Uno')
    const ref = { collection: 'profile', key: 'main' } as const
    const [listed] = (await backend.query(api.history.listDocuments, {}))
      .documents
    const { versions } = await backend.query(api.history.listVersions, ref)
    const [version] = versions
    if (version === undefined) {
      throw new Error('Expected a version')
    }

    await backend.mutation(api.history.restore, {
      versionId: version.versionId,
    })

    const [restored] = await backend.query(api.activity.listActivity, {})
    expect(restored?.title).toBe(listed?.title)
    expect(restored?.title).toBe('Anders Planck')
  })

  test('a publish repeated with the same request is logged once', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    const requestId = crypto.randomUUID()

    await publishSubtitle(backend, 'Uno', requestId)
    await publishSubtitle(backend, 'Uno', requestId)

    expect(await listKinds(backend)).toEqual(['published'])
  })

  test('a scheduled publish is logged as scheduled', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    const { revision } = await backend.mutation(api.content.saveDraft, {
      edit: { collection: 'profile', key: 'main' },
    })

    await backend.mutation(api.content.publish, {
      selection: [{ collection: 'profile', key: 'main', revision }],
      note: '',
      requestId: crypto.randomUUID(),
      scheduledAt: Date.now() + 60 * 60 * 1000,
    })

    expect(await listKinds(backend)).toEqual(['scheduled'])
  })

  test('reserved terms and rule settings are logged without their text', async () => {
    const backend = await createOwnerBackend()

    await backend.mutation(api.rules.addTerm, { term: 'Quuxbrand' })
    await backend.mutation(api.rules.chooseRuleSetting, {
      key: 'image-weight',
      isEnabled: false,
      severity: 'warn',
    })
    await backend.mutation(api.rules.removeTerm, { term: 'Quuxbrand' })

    const rows = await backend.query(api.activity.listActivity, {})
    expect(rows.map(({ entry }) => entry)).toEqual([
      { kind: 'reserved-term-removed' },
      { kind: 'rule-setting-changed', rule: 'image-weight' },
      { kind: 'reserved-term-added' },
    ])
    expect(JSON.stringify(rows)).not.toMatch(/quuxbrand/i)
  })

  test('revoking all sessions is logged with how many ended', async () => {
    const base = createAuthBackend()
    const owner = await signInAsOwner(base)

    await owner.mutation(api.sessions.revokeAllSessions, {})

    const rows = await base.run((ctx) => ctx.db.query('activity').collect())
    expect(rows.map(({ entry }) => entry)).toEqual([
      { kind: 'all-sessions-revoked', sessionCount: 1 },
    ])
  })
})
