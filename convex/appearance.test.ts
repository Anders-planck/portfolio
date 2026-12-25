import { afterEach, describe, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import { type Appearance, DEFAULT_APPEARANCE } from './model/appearance'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'

const KEY = 'site'
const PREVIEW_SECRET = 'test-preview-secret-of-at-least-32-bytes'

const DARK_APPEARANCE: Appearance = {
  theme: {
    basePx: 18,
    ratio: 1.333,
    fonts: { body: 'Inter', heading: 'Fraunces', code: 'JetBrains Mono' },
    radiusMultiplier: 0.5,
    mode: 'dark',
  },
  motion: {
    ...DEFAULT_APPEARANCE.motion,
    tempo: 1.2,
    character: 'crisp',
    entryDistancePx: 40,
  },
}

function saveAppearance(backend: SignedInBackend, fields: Partial<Appearance>) {
  return backend.mutation(api.content.saveDraft, {
    edit: { collection: 'appearance', key: KEY, fields },
  })
}

async function publishAppearance(
  backend: SignedInBackend,
  fields: Partial<Appearance>,
) {
  const { revision } = await saveAppearance(backend, fields)
  return backend.mutation(api.content.publish, {
    selection: [{ collection: 'appearance', key: KEY, revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
}

test('the defaults are served before anything is published', async () => {
  const backend = await createOwnerBackend()
  expect(await backend.query(api.appearance.getPublished, {})).toEqual(
    DEFAULT_APPEARANCE,
  )
})

test('a saved draft is not served until it is published', async () => {
  const backend = await createOwnerBackend()
  await saveAppearance(backend, DARK_APPEARANCE)
  expect(await backend.query(api.appearance.getPublished, {})).toEqual(
    DEFAULT_APPEARANCE,
  )
  const outcome = await publishAppearance(backend, DARK_APPEARANCE)
  expect(outcome.status).toBe('published')
  expect(await backend.query(api.appearance.getPublished, {})).toEqual(
    DARK_APPEARANCE,
  )
})

test('a new publish replaces the live params, and a rollback brings the old ones back', async () => {
  const backend = await createOwnerBackend()
  const first = await publishAppearance(backend, DARK_APPEARANCE)
  if (first.status !== 'published') {
    throw new Error('Expected the first publish to go live')
  }
  const quicker: Appearance = {
    ...DARK_APPEARANCE,
    motion: { ...DARK_APPEARANCE.motion, tempo: 0.8, character: 'expressive' },
  }
  await publishAppearance(backend, quicker)
  expect(await backend.query(api.appearance.getPublished, {})).toEqual(quicker)
  await backend.mutation(api.content.rollback, {
    releaseId: first.releaseId,
    requestId: crypto.randomUUID(),
  })
  expect(await backend.query(api.appearance.getPublished, {})).toEqual(
    DARK_APPEARANCE,
  )
})

describe('a theme put back as the site shows it waits for nothing', () => {
  async function readWaiting(backend: SignedInBackend) {
    const pending = await backend.query(api.publishing.getPendingChanges, {})
    const { pendingCount } = await backend.query(api.overview.getMenuCounts, {})
    return { documents: pending.documents, pendingCount }
  }

  test('never published: back to the defaults the site serves', async () => {
    const backend = await createOwnerBackend()
    await saveAppearance(backend, DARK_APPEARANCE)
    expect((await readWaiting(backend)).pendingCount).toBe(1)

    await saveAppearance(backend, DEFAULT_APPEARANCE)

    expect(await readWaiting(backend)).toEqual({
      documents: [],
      pendingCount: 0,
    })
  })

  test('published: the live version restored from Cronologia', async () => {
    const backend = await createOwnerBackend()
    await publishAppearance(backend, DARK_APPEARANCE)
    await saveAppearance(backend, DEFAULT_APPEARANCE)
    const [live] = (
      await backend.query(api.history.listVersions, {
        collection: 'appearance',
        key: KEY,
      })
    ).versions
    if (live === undefined) {
      throw new Error('Expected the published version in Cronologia')
    }

    await backend.mutation(api.history.restore, { versionId: live.versionId })

    expect(await readWaiting(backend)).toEqual({
      documents: [],
      pendingCount: 0,
    })
  })
})

test('a number out of its range cannot be saved', async () => {
  const backend = await createOwnerBackend()
  await expect(
    saveAppearance(backend, {
      theme: { ...DARK_APPEARANCE.theme, basePx: 4 },
    }),
  ).rejects.toThrow('out of their limits')
  await expect(
    saveAppearance(backend, {
      motion: {
        ...DARK_APPEARANCE.motion,
        cursor: { ...DARK_APPEARANCE.motion.cursor, ringInertia: 4 },
      },
    }),
  ).rejects.toThrow('out of their limits')
})

test('a cursor word past 16 characters cannot be saved', async () => {
  const backend = await createOwnerBackend()
  await expect(
    saveAppearance(backend, {
      motion: {
        ...DARK_APPEARANCE.motion,
        cursorLabels: { slab: '', note: 'x'.repeat(17), block: '' },
      },
    }),
  ).rejects.toThrow('out of their limits')
})

test('a font name that could break out of CSS is saved but blocks the publish', async () => {
  const backend = await createOwnerBackend()
  const outcome = await publishAppearance(backend, {
    theme: {
      ...DARK_APPEARANCE.theme,
      fonts: {
        ...DARK_APPEARANCE.theme.fonts,
        body: 'Inter; } body { display: none',
      },
    },
  })
  expect(outcome.status).toBe('blocked')
  expect(
    outcome.status === 'blocked' &&
      outcome.findings.map(({ rule, field }) => [rule, field]),
  ).toEqual([['appearance-font-name', 'theme.fonts.body']])
  expect(await backend.query(api.appearance.getPublished, {})).toEqual(
    DEFAULT_APPEARANCE,
  )
})

test('a font name too long to save is refused', async () => {
  const backend = await createOwnerBackend()
  await expect(
    saveAppearance(backend, {
      theme: {
        ...DARK_APPEARANCE.theme,
        fonts: { ...DARK_APPEARANCE.theme.fonts, code: 'x'.repeat(500) },
      },
    }),
  ).rejects.toThrow('out of their limits')
})

test('the editor limits are for the owner only', async () => {
  const backend = await createOwnerBackend()
  expect(
    (await backend.query(api.appearance.getEditorLimits, {})).tempo,
  ).toEqual({ min: 0.75, max: 1.5 })
})

const OLD_THEME = DARK_APPEARANCE.theme

test('a draft saved before the motion params of ticket 16 reads with their defaults', async () => {
  const backend = await createOwnerBackend()
  await backend.run((ctx) =>
    ctx.db.insert('appearance', {
      key: KEY,
      theme: OLD_THEME,
      // The shape of the first appearance table: tempo and character only.
      motion: { tempo: 1.2, character: 'crisp' },
      revision: 3,
      updatedAt: 1,
    }),
  )
  const { revision } = await saveAppearance(backend, {})
  expect(revision).toBe(4)
  const outcome = await backend.mutation(api.content.publish, {
    selection: [{ collection: 'appearance', key: KEY, revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
  expect(outcome.status).toBe('published')
  expect(await backend.query(api.appearance.getPublished, {})).toEqual({
    theme: OLD_THEME,
    motion: {
      ...DEFAULT_APPEARANCE.motion,
      tempo: 1.2,
      character: 'crisp',
    },
  })
})

test('a magnet stored without a text strength keeps the label where it moved', async () => {
  const backend = await createOwnerBackend()
  await backend.run((ctx) =>
    ctx.db.insert('appearance', {
      key: KEY,
      theme: OLD_THEME,
      motion: {
        tempo: 1,
        character: 'standard',
        magnetic: { radiusPx: 120, strength: 0.5 },
      },
      revision: 1,
      updatedAt: 1,
    }),
  )
  const { revision } = await saveAppearance(backend, {})
  await backend.mutation(api.content.publish, {
    selection: [{ collection: 'appearance', key: KEY, revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })

  const published = await backend.query(api.appearance.getPublished, {})

  expect(published.theme).toEqual(OLD_THEME)
  expect(published.motion.magnetic).toMatchObject({
    radiusPx: 120,
    strength: 0.5,
  })
  // The share the label followed before it had its own: 0.5 × 12 / 35.
  expect(published.motion.magnetic.textStrength).toBeCloseTo(0.1714, 4)
})

test('a version stored before the motion params of ticket 16 is served with their defaults', async () => {
  const backend = await createOwnerBackend()
  await publishAppearance(backend, DARK_APPEARANCE)
  await backend.run(async (ctx) => {
    // The published one: the initial version (S-D9) is written before it.
    const version = await ctx.db.query('versions').order('desc').first()
    if (version === null) {
      throw new Error('Expected a published version')
    }
    await ctx.db.patch(version._id, {
      snapshot: {
        collection: 'appearance',
        key: KEY,
        fields: {
          theme: OLD_THEME,
          motion: { tempo: 0.9, character: 'standard' },
        },
        content: [],
      },
    })
  })
  expect(await backend.query(api.appearance.getPublished, {})).toEqual({
    theme: OLD_THEME,
    motion: { ...DEFAULT_APPEARANCE.motion, tempo: 0.9 },
  })
})

describe('preview of the draft', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })

  async function createBackendWithDraft() {
    vi.stubEnv('PREVIEW_TOKEN_SECRET', PREVIEW_SECRET)
    const backend = await createOwnerBackend()
    await saveAppearance(backend, DARK_APPEARANCE)
    return backend
  }

  async function createToken(
    backend: SignedInBackend,
    target: { collection: 'appearance' | 'page'; key: string },
  ) {
    const { token } = await backend.mutation(api.content.createPreviewToken, {
      ...target,
      locale: 'it',
    })
    return token
  }

  function readPreview(backend: SignedInBackend, token: string) {
    return backend.action(api.appearance.getPreview, { token })
  }

  test('a token for the appearance reads the draft, the public the release', async () => {
    const backend = await createBackendWithDraft()
    const token = await createToken(backend, {
      collection: 'appearance',
      key: KEY,
    })

    expect(await readPreview(backend, token)).toEqual(DARK_APPEARANCE)
    expect(await backend.query(api.appearance.getPublished, {})).toEqual(
      DEFAULT_APPEARANCE,
    )
  })

  test('an expired token gets nothing of the draft', async () => {
    vi.useFakeTimers()
    const backend = await createBackendWithDraft()
    const token = await createToken(backend, {
      collection: 'appearance',
      key: KEY,
    })
    vi.advanceTimersByTime(2 * 60 * 60 * 1000)

    expect(await readPreview(backend, token)).toBeNull()
  })

  test('a token for another document gets nothing of the draft', async () => {
    const backend = await createBackendWithDraft()
    for (const target of [
      { collection: 'page', key: 'home' },
      { collection: 'appearance', key: 'other' },
    ] as const) {
      const token = await createToken(backend, target)

      expect(await readPreview(backend, token)).toBeNull()
    }
  })

  test('no token, or one this backend did not sign, is refused', async () => {
    const backend = await createBackendWithDraft()

    await expect(readPreview(backend, '')).rejects.toThrow()
    await expect(readPreview(backend, 'forged.token')).rejects.toThrow()
  })

  test('a draft font that could not be published never reaches the CSS', async () => {
    const backend = await createBackendWithDraft()
    await saveAppearance(backend, {
      theme: {
        ...DARK_APPEARANCE.theme,
        fonts: { ...DARK_APPEARANCE.theme.fonts, body: 'Inter;}body{' },
      },
    })
    const token = await createToken(backend, {
      collection: 'appearance',
      key: KEY,
    })

    expect(await readPreview(backend, token)).toEqual(DEFAULT_APPEARANCE)
  })
})

test('values the older, wider limits allowed move to the new edges, theme kept', async () => {
  const backend = await createOwnerBackend()
  await backend.run((ctx) =>
    ctx.db.insert('appearance', {
      key: KEY,
      theme: OLD_THEME,
      motion: {
        tempo: 1,
        character: 'standard',
        entryDistancePx: 100,
        magnetic: { radiusPx: 30, strength: 0.8 },
      },
      revision: 1,
      updatedAt: 1,
    }),
  )
  const { revision } = await saveAppearance(backend, {})
  await backend.mutation(api.content.publish, {
    selection: [{ collection: 'appearance', key: KEY, revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })

  const published = await backend.query(api.appearance.getPublished, {})

  expect(published.theme).toEqual(OLD_THEME)
  expect(published.motion.entryDistancePx).toBe(60)
  expect(published.motion.magnetic).toMatchObject({
    radiusPx: 60,
    strength: 0.6,
  })
})
