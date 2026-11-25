import { expect, test } from 'vitest'

import { EMPTY_SCENE_FIELDS } from './scene'
import { sceneFacesRule } from './scenerule'

const FACE = { key: 'front', year: 2025, projectKey: null }

function createScene(faceCount: number) {
  return {
    collection: 'scene' as const,
    key: 'home',
    fields: { ...EMPTY_SCENE_FIELDS, faces: Array(faceCount).fill(FACE) },
    content: [],
  }
}

test('a scene without its four faces does not publish', () => {
  expect(sceneFacesRule(createScene(0))).toMatchObject([
    { rule: 'scene-faces', severity: 'block', field: 'faces' },
  ])
})

test('a scene with four faces passes', () => {
  expect(sceneFacesRule(createScene(4))).toEqual([])
})
