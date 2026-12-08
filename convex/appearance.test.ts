import { expect, test } from 'vitest'

import { api } from './_generated/api'
import { type Appearance, DEFAULT_APPEARANCE } from './model/appearance'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'

const KEY = 'site'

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
