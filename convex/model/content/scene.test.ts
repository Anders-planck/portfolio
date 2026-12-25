import { expect, test } from 'vitest'

import {
  areSceneFieldsInLimits,
  areSceneLabelsInLimits,
  EMPTY_SCENE_FIELDS,
} from './scene'

const FACE = { key: 'front', year: 2025, projectKey: null }

test('the default scene settings with four faces are in range', () => {
  expect(
    areSceneFieldsInLimits({
      ...EMPTY_SCENE_FIELDS,
      faces: [FACE, FACE, FACE, FACE],
    }),
  ).toBe(true)
})

test('an edit that names no settings is in range', () => {
  expect(areSceneFieldsInLimits({})).toBe(true)
})

test('the Block has exactly four faces', () => {
  expect(areSceneFieldsInLimits({ faces: [FACE, FACE, FACE, FACE] })).toBe(true)
  expect(areSceneFieldsInLimits({ faces: [FACE, FACE, FACE] })).toBe(false)
})

test('a face year outside the years dates may use is refused', () => {
  expect(
    areSceneFieldsInLimits({
      faces: [FACE, FACE, FACE, { ...FACE, year: 1989 }],
    }),
  ).toBe(false)
})

test('a chapter turn or size out of range is refused', () => {
  expect(
    areSceneFieldsInLimits({
      chapterMotion: [{ chapterKey: 'hero', turnDeg: 400, scale: 1 }],
    }),
  ).toBe(false)
  expect(
    areSceneFieldsInLimits({
      chapterMotion: [{ chapterKey: 'hero', turnDeg: 90, scale: 2 }],
    }),
  ).toBe(false)
})

test('drag and pointer angles out of range are refused', () => {
  expect(
    areSceneFieldsInLimits({ drag: { isEnabled: true, pitchLimitDeg: 41 } }),
  ).toBe(false)
  expect(
    areSceneFieldsInLimits({
      pointerFollow: {
        isEnabled: true,
        yawDeg: 30,
        pitchDeg: 10,
        afterTurnDeg: 21,
      },
    }),
  ).toBe(false)
})

test('a face label longer than 24 characters is refused', () => {
  const toContent = (label: string) => ({
    faces: [{ faceKey: 'backend', label }],
  })

  expect(areSceneLabelsInLimits(toContent('Backend distribuito e cl'))).toBe(
    true,
  )
  expect(areSceneLabelsInLimits(toContent('Backend distribuito e cloud'))).toBe(
    false,
  )
  expect(areSceneLabelsInLimits({})).toBe(true)
})
