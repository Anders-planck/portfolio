import { sessionIdentity } from '@convex-dev/auth/test'
import { ConvexError } from 'convex/values'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import type { Id } from './_generated/dataModel'
import {
  type AuthBackend,
  createAuthBackend,
  saveWrittenProfile,
  type SignedInBackend,
  signInAsOwner,
  stubLocalOwnerEnv,
  TEST_OWNER_GITHUB_ID,
  TEST_SIGN_IN_SECRET,
} from './owner.fixture'

const PROFILE = { collection: 'profile', key: 'main' } as const
const PREVIEW_SECRET = 'test-preview-secret-of-at-least-32-bytes'
const RESERVED_TERMS_SALT = 'test-reserved-terms-salt-of-32-bytes'
const OTHER_GITHUB_ID = '2000002'

afterEach(() => {
  vi.unstubAllEnvs()
})

/** What the calls need to exist: a release to roll back, an image to describe. */
interface ExistingRecords {
  releaseId: Id<'releases'>
  mediaId: Id<'media'>
  versionId: Id<'versions'>
  trashId: Id<'trash'>
}

/** An upload request; storage is not configured here, which is not a refusal. */
const UPLOAD = {
  requestId: '0f8b3c52-6f0e-4a7e-9a59-1f9e8d6b2c11',
  fileName: 'bussola-chat.png',
  mime: 'image/png',
  bytes: 240_000,
  widthPx: 1440,
  heightPx: 900,
}

/** One call to every Translations function, as `caller`. */
function callEveryTranslationFunction(caller: AuthBackend | SignedInBackend) {
  return [
    caller.query(api.translations.getOverview, {}),
    caller.query(api.translations.getDocument, {
      document: PROFILE,
      locale: 'en',
    }),
    caller.mutation(api.translations.saveText, {
      document: PROFILE,
      locale: 'en',
      field: 'subtitle',
      text: 'Draft',
      revision: 1,
    }),
    caller.mutation(api.translations.markReviewed, {
      document: PROFILE,
      locale: 'en',
      fields: ['subtitle'],
      revision: 1,
    }),
    caller.query(api.translations.listGlossaryTerms, {}),
    caller.mutation(api.translations.saveGlossaryEntry, {
      term: 'diff',
      rule: { kind: 'keep' },
    }),
    caller.mutation(api.translations.removeGlossaryEntry, { term: 'diff' }),
  ]
}

/** One call to every CMS function, as `caller` (ADR 0005: all of them). */
function callEveryCmsFunction(
  caller: AuthBackend | SignedInBackend,
  { releaseId, mediaId, versionId, trashId }: ExistingRecords,
) {
  return [
    caller.mutation(api.content.saveDraft, {
      edit: {
        ...PROFILE,
        localeEdit: { locale: 'it', content: { subtitle: 'Bozza' } },
      },
    }),
    caller.mutation(api.content.publish, {
      selection: [{ ...PROFILE, revision: 1 }],
      note: '',
      requestId: crypto.randomUUID(),
    }),
    caller.mutation(api.content.rollback, {
      releaseId,
      requestId: crypto.randomUUID(),
    }),
    caller.query(api.content.getEditableDraft, { ...PROFILE, locale: 'it' }),
    caller.query(api.content.getDraftFindings, PROFILE),
    caller.mutation(api.content.createPreviewToken, {
      ...PROFILE,
      locale: 'it',
    }),
    caller.query(api.projects.listChoices, {}),
    caller.query(api.home.getEditorLimits, {}),
    caller.query(api.percorso.listMilestones, {}),
    caller.query(api.percorso.getEditorLimits, {}),
    caller.mutation(api.percorso.swapFaces, {
      first: { key: 'madisoft', revision: 1 },
      second: { key: 'unife', revision: 1 },
    }),
    caller.query(api.metrics.getSourcesOverview, {}),
    caller.mutation(api.metrics.createMetric, {
      key: 'test-files',
      label: 'file di test',
      unit: 'conteggi',
      format: 'at-least',
      source: { kind: 'manual' },
    }),
    caller.mutation(api.metrics.recordManualCount, {
      key: 'test-files',
      value: 750,
      countedAt: Date.UTC(2026, 10, 23),
      evidence: 'Conteggio a mano',
    }),
    caller.mutation(api.metrics.chooseLargeNumberStyle, {
      largeNumberStyle: 'exact',
    }),
    caller.action(api.metrics.refreshNow, {}),
    caller.query(api.sessions.listSessions, {}),
    caller.mutation(api.sessions.revokeSession, { sessionId: 'elsewhere' }),
    caller.query(api.media.listMedia, {}),
    caller.action(api.media.createUploadUrl, UPLOAD),
    caller.action(api.media.completeUpload, UPLOAD),
    caller.mutation(api.media.saveAlt, { mediaId, locale: 'it', alt: 'Chat' }),
    caller.query(api.notes.listNotes, {}),
    caller.mutation(api.notes.createNote, { key: 'note-owner-check' }),
    caller.query(api.notes.getEditableNote, {
      key: 'note-owner-check',
      locale: 'it',
    }),
    caller.mutation(api.notes.saveDraft, {
      key: 'note-owner-check',
      fields: { slug: 'controllo' },
    }),
    caller.query(api.rules.getRulesOverview, {}),
    caller.mutation(api.rules.chooseRuleSetting, {
      key: 'image-weight',
      isEnabled: false,
      severity: 'warn',
    }),
    caller.mutation(api.rules.addTerm, { term: 'zorpwidget' }),
    caller.mutation(api.rules.removeTerm, { term: 'zorpwidget' }),
    caller.query(api.rules.listLiveViolations, {}),
    caller.query(api.publishing.getPendingChanges, {}),
    caller.query(api.publishing.listReleases, {}),
    caller.query(api.publishing.getRollbackPreview, { releaseId }),
    caller.query(api.overview.getOverview, {}),
    caller.query(api.history.listDocuments, {}),
    caller.query(api.history.listVersions, PROFILE),
    caller.query(api.history.getVersionDetail, { versionId }),
    caller.mutation(api.history.restore, { versionId }),
    caller.query(api.trash.listTrash, {}),
    caller.mutation(api.trash.restore, { trashId }),
    caller.query(api.activity.listActivity, {}),
    ...callEveryTranslationFunction(caller),
  ]
}

/** How many CMS functions `callEveryCmsFunction` calls. */
const CMS_FUNCTION_COUNT = 49

/** A backend with a published release and an image, and the owner’s session on it. */
async function createBackendWithExistingRecords() {
  const backend = createAuthBackend()
  return { backend, ...(await publishFirstRelease(backend)) }
}

/** Publishes one release with a fresh owner session on `backend`. */
async function publishFirstRelease(backend: AuthBackend) {
  const owner = await signInAsOwner(backend)
  await saveWrittenProfile(owner)
  vi.stubEnv('PREVIEW_TOKEN_SECRET', PREVIEW_SECRET)
  vi.stubEnv('RESERVED_TERMS_SALT', RESERVED_TERMS_SALT)
  const { revision } = await owner.mutation(api.content.saveDraft, {
    edit: {
      ...PROFILE,
      localeEdit: { locale: 'it', content: { subtitle: 'Prima' } },
    },
  })
  const outcome = await owner.mutation(api.content.publish, {
    selection: [{ ...PROFILE, revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
  if (outcome.status !== 'published') {
    throw new Error(`Expected a published release, got ${outcome.status}`)
  }
  const mediaId = await backend.mutation(internal.media.recordUploadedMedia, {
    ...UPLOAD,
    mime: 'image/png',
    objectKey: `media/${UPLOAD.requestId}/bussola-chat.png`,
  })
  const { versions } = await owner.query(api.history.listVersions, PROFILE)
  const [version] = versions
  await owner.mutation(api.projects.createProject, { key: 'trashed' })
  await owner.mutation(api.projects.deleteProject, { key: 'trashed' })
  const [trashed] = await owner.query(api.trash.listTrash, {})
  if (version === undefined || trashed === undefined) {
    throw new Error('Expected a version and a trashed project')
  }
  return {
    owner,
    existing: {
      releaseId: outcome.releaseId,
      mediaId,
      versionId: version.versionId,
      trashId: trashed.trashId,
    },
  }
}

async function expectEveryCallRefused(
  calls: Promise<unknown>[],
  kind: 'signed-out' | 'not-owner',
) {
  const outcomes = await Promise.allSettled(calls)
  expect(outcomes).toHaveLength(CMS_FUNCTION_COUNT)
  for (const outcome of outcomes) {
    expect(outcome.status).toBe('rejected')
    if (outcome.status === 'rejected') {
      expect(outcome.reason).toBeInstanceOf(ConvexError)
      expect((outcome.reason as ConvexError<{ kind: string }>).data).toEqual({
        kind,
      })
    }
  }
}

describe('requireOwner on every CMS function', () => {
  test('the owner can call every CMS function', async () => {
    const { owner, existing } = await createBackendWithExistingRecords()

    const outcomes = await Promise.allSettled(
      callEveryCmsFunction(owner, existing),
    )

    expect(outcomes.map((outcome) => outcome.status)).toEqual(
      Array(CMS_FUNCTION_COUNT).fill('fulfilled'),
    )
  })

  test('an anonymous caller is refused by every CMS function', async () => {
    const { backend, existing } = await createBackendWithExistingRecords()

    await expectEveryCallRefused(
      callEveryCmsFunction(backend, existing),
      'signed-out',
    )
  })

  test('a signed-in account removed from the allowlist is refused at once', async () => {
    const { owner, existing } = await createBackendWithExistingRecords()
    vi.stubEnv('OWNER_GITHUB_IDS', OTHER_GITHUB_ID)

    await expectEveryCallRefused(
      callEveryCmsFunction(owner, existing),
      'not-owner',
    )
  })

  test('a signed-out session is refused by every CMS function', async () => {
    const backend = createAuthBackend()
    stubLocalOwnerEnv()
    const tokens = await backend.mutation(internal.e2e.signInAsTestOwner, {
      secret: TEST_SIGN_IN_SECRET,
      ownerIndex: 0,
    })
    const { existing } = await publishFirstRelease(backend)
    await backend.mutation(api.auth.signOut, {
      refreshToken: tokens.refreshToken,
    })

    await expectEveryCallRefused(
      callEveryCmsFunction(
        backend.withIdentity(sessionIdentity(tokens)),
        existing,
      ),
      'signed-out',
    )
  })

  test('a forged identity without a session is refused', async () => {
    const { backend, existing } = await createBackendWithExistingRecords()

    await expectEveryCallRefused(
      callEveryCmsFunction(
        backend.withIdentity({ subject: 'not-a-session' }),
        existing,
      ),
      'signed-out',
    )
  })
})

describe('viewer', () => {
  test('anonymous callers are signed out', async () => {
    const backend = createAuthBackend()
    stubLocalOwnerEnv()

    expect(await backend.query(api.users.getViewer, {})).toEqual({
      status: 'signed-out',
    })
  })

  test('the owner sees their login', async () => {
    const owner = await signInAsOwner(createAuthBackend())

    expect(await owner.query(api.users.getViewer, {})).toEqual({
      status: 'owner',
      login: 'e2e-owner',
      name: 'e2e-owner',
    })
  })

  test('an owner removed from the allowlist is not the owner', async () => {
    const owner = await signInAsOwner(createAuthBackend())
    vi.stubEnv('OWNER_GITHUB_IDS', OTHER_GITHUB_ID)

    expect(await owner.query(api.users.getViewer, {})).toEqual({
      status: 'not-owner',
    })
  })
})

describe('GitHub sign-in', () => {
  const githubSignIn = (id: string) => ({
    name: 'github' as const,
    profile: {
      id,
      login: 'someone',
      name: 'Someone',
      emailVerified: true,
      avatarUrl: 'https://avatars.example.com/someone',
    },
  })

  test('an allowlisted account gets one owner user, kept in step', async () => {
    const backend = createAuthBackend()
    stubLocalOwnerEnv()

    const firstId = await backend.mutation(internal.users.admitGithubUser, {
      method: githubSignIn(TEST_OWNER_GITHUB_ID),
    })
    const secondId = await backend.mutation(internal.users.admitGithubUser, {
      method: githubSignIn(TEST_OWNER_GITHUB_ID),
    })

    expect(secondId).toBe(firstId)
    expect(await backend.run((ctx) => ctx.db.get(firstId))).toMatchObject({
      githubId: TEST_OWNER_GITHUB_ID,
      login: 'someone',
      role: 'owner',
    })
  })

  test('the first sign-in is logged as one, like every later one', async () => {
    const backend = createAuthBackend()
    stubLocalOwnerEnv()

    const userId = await backend.mutation(internal.users.admitGithubUser, {
      method: githubSignIn(TEST_OWNER_GITHUB_ID),
    })
    await backend.mutation(internal.users.readmitGithubUser, {
      method: githubSignIn(TEST_OWNER_GITHUB_ID),
      userId,
    })

    const kinds = await backend.run(async (ctx) =>
      (await ctx.db.query('activity').take(10)).map(({ entry }) => entry.kind),
    )
    // Convex Auth runs `createUser` then (on the next sign-in) `onSignIn`.
    expect(kinds).toEqual(['signed-in', 'signed-in'])
  })

  test('an account off the allowlist is refused and gets no user', async () => {
    const backend = createAuthBackend()
    stubLocalOwnerEnv()

    await expect(
      backend.mutation(internal.users.admitGithubUser, {
        method: githubSignIn(OTHER_GITHUB_ID),
      }),
    ).rejects.toThrow(ConvexError)
    expect(await backend.run((ctx) => ctx.db.query('users').take(10))).toEqual(
      [],
    )
  })

  test('a later sign-in of an account removed from the allowlist is refused', async () => {
    const backend = createAuthBackend()
    stubLocalOwnerEnv()
    const userId = await backend.mutation(internal.users.admitGithubUser, {
      method: githubSignIn(TEST_OWNER_GITHUB_ID),
    })
    vi.stubEnv('OWNER_GITHUB_IDS', OTHER_GITHUB_ID)

    await expect(
      backend.mutation(internal.users.readmitGithubUser, {
        method: githubSignIn(TEST_OWNER_GITHUB_ID),
        userId,
      }),
    ).rejects.toThrow(ConvexError)
  })
})
