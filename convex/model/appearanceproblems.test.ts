import { expect, test } from 'vitest'

import {
  type Appearance,
  APPEARANCE_LIMITS,
  DEFAULT_APPEARANCE,
} from './appearance'
import {
  findAppearanceProblems,
  toServedAppearanceFromStored,
} from './appearanceproblems'

function withTheme(theme: Partial<Appearance['theme']>): Appearance {
  return {
    ...DEFAULT_APPEARANCE,
    theme: { ...DEFAULT_APPEARANCE.theme, ...theme },
  }
}

test('the defaults can be published', () => {
  expect(findAppearanceProblems(DEFAULT_APPEARANCE)).toEqual([])
})

test('the range limits are inclusive', () => {
  expect(
    findAppearanceProblems({
      theme: { ...DEFAULT_APPEARANCE.theme, basePx: 20, radiusMultiplier: 0.5 },
      motion: { ...DEFAULT_APPEARANCE.motion, tempo: 0.75, character: 'crisp' },
    }),
  ).toEqual([])
})

test('every number out of range is reported with its field', () => {
  expect(
    findAppearanceProblems({
      theme: {
        ...DEFAULT_APPEARANCE.theme,
        basePx: 11,
        ratio: Number.NaN,
        radiusMultiplier: 4,
      },
      motion: { ...DEFAULT_APPEARANCE.motion, tempo: 2 },
    }),
  ).toEqual([
    { kind: 'out-of-range', field: 'theme.basePx', min: 12, max: 20 },
    { kind: 'out-of-range', field: 'theme.ratio', min: 1.1, max: 1.5 },
    { kind: 'out-of-range', field: 'theme.radiusMultiplier', min: 0.5, max: 2 },
    { kind: 'out-of-range', field: 'motion.tempo', min: 0.75, max: 1.5 },
  ])
})

test('font names with multiple words or hyphens pass', () => {
  expect(
    findAppearanceProblems(
      withTheme({
        fonts: {
          body: 'IBM Plex Sans',
          heading: 'Noto Serif',
          code: 'ui-monospace',
        },
      }),
    ),
  ).toEqual([])
})

test('a font name that could break out of CSS is reported', () => {
  expect(
    findAppearanceProblems(
      withTheme({
        fonts: { body: 'Inter"', heading: 'a, serif', code: 'x}</style>' },
      }),
    ),
  ).toEqual([
    { kind: 'not-a-font-name', field: 'theme.fonts.body' },
    { kind: 'not-a-font-name', field: 'theme.fonts.heading' },
    { kind: 'not-a-font-name', field: 'theme.fonts.code' },
  ])
})

test('a CSS-wide keyword is not a font name, in any case', () => {
  expect(
    findAppearanceProblems(
      withTheme({
        fonts: { body: 'inherit', heading: 'Revert-Layer', code: 'DEFAULT' },
      }),
    ),
  ).toEqual([
    { kind: 'not-a-font-name', field: 'theme.fonts.body' },
    { kind: 'not-a-font-name', field: 'theme.fonts.heading' },
    { kind: 'not-a-font-name', field: 'theme.fonts.code' },
  ])
  for (const keyword of ['initial', 'unset', 'revert']) {
    expect(
      findAppearanceProblems(
        withTheme({
          fonts: { body: keyword, heading: 'Figtree', code: 'ui-monospace' },
        }),
      ),
    ).toEqual([{ kind: 'not-a-font-name', field: 'theme.fonts.body' }])
  }
})

test('nothing stored serves the defaults', () => {
  expect(toServedAppearanceFromStored(null)).toEqual(DEFAULT_APPEARANCE)
})

test('stored params that keep every rule are served as they are', () => {
  const stored = withTheme({ basePx: 18, mode: 'dark' })
  expect(toServedAppearanceFromStored(stored)).toEqual(stored)
})

test('stored params that break a rule serve the defaults', () => {
  expect(
    toServedAppearanceFromStored(
      withTheme({
        fonts: { body: 'x</style>', heading: 'Figtree', code: 'ui-monospace' },
      }),
    ),
  ).toEqual(DEFAULT_APPEARANCE)
  expect(toServedAppearanceFromStored(withTheme({ basePx: 99 }))).toEqual(
    DEFAULT_APPEARANCE,
  )
})

test('every motion knob has its own range, edges included', () => {
  const edges = (key: 'min' | 'max'): Appearance['motion'] => ({
    ...DEFAULT_APPEARANCE.motion,
    entryDistancePx: key === 'min' ? 0 : 120,
    staggerDelayMs: key === 'min' ? 0 : 300,
    lineDelayMs: key === 'min' ? 0 : 300,
    cursor: {
      isEnabled: true,
      ringInertia: key === 'min' ? 0.05 : 1,
      ringDiameterPx: key === 'min' ? 16 : 96,
      linkDiameterPx: key === 'min' ? 16 : 128,
      labelDiameterPx: key === 'min' ? 48 : 160,
    },
    magnetic: {
      radiusPx: key === 'min' ? 0 : 400,
      strength: key === 'min' ? 0 : 1,
    },
    cardTilt: {
      pitchDeg: key === 'min' ? 0 : 20,
      yawDeg: key === 'min' ? 0 : 20,
    },
  })
  for (const key of ['min', 'max'] as const) {
    expect(
      findAppearanceProblems({ ...DEFAULT_APPEARANCE, motion: edges(key) }),
    ).toEqual([])
  }
})

test('a motion knob out of range or not a number is reported by its path', () => {
  const problems = findAppearanceProblems({
    ...DEFAULT_APPEARANCE,
    motion: {
      ...DEFAULT_APPEARANCE.motion,
      entryDistancePx: 500,
      cursor: { ...DEFAULT_APPEARANCE.motion.cursor, ringInertia: Number.NaN },
      magnetic: { radiusPx: -1, strength: 2 },
      cardTilt: { pitchDeg: 30, yawDeg: 0 },
    },
  })
  expect(problems.map(({ field }) => field)).toEqual([
    'motion.entryDistancePx',
    'motion.cursor.ringInertia',
    'motion.magnetic.radiusPx',
    'motion.magnetic.strength',
    'motion.cardTilt.pitchDeg',
  ])
})

test('a cursor label longer than the ring can hold is reported by its path', () => {
  const problems = findAppearanceProblems({
    ...DEFAULT_APPEARANCE,
    motion: {
      ...DEFAULT_APPEARANCE.motion,
      cursorLabels: { slab: 'x'.repeat(17), note: 'Leggi', block: '' },
    },
  })
  expect(problems).toEqual([
    {
      kind: 'out-of-range',
      field: 'motion.cursorLabels.slab',
      min: 0,
      max: 16,
    },
  ])
})

test('the text scale and radius ranges are the ones the CMS mockup offers', () => {
  expect(APPEARANCE_LIMITS).toMatchObject({
    basePx: { min: 12, max: 20 },
    ratio: { min: 1.1, max: 1.5 },
    radiusMultiplier: { min: 0.5, max: 2 },
  })
})
