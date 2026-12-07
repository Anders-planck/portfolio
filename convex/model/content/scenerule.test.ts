import { expect, test } from 'vitest'

import { EMPTY_SCENE_FIELDS } from './scene'
import { sceneFacesRule, sceneMotionRule } from './scenerule'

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

function toContext(chapterKeys: string[] | null) {
  return {
    metricKeys: new Set<string>(),
    noteSlugClaims: [],
    noteCount: 0,
    media: new Map(),
    pageChapterKeys:
      chapterKeys === null
        ? new Map<string, ReadonlySet<string>>()
        : new Map([['home', new Set(chapterKeys)]]),
  }
}

function createSceneWithMotion(chapterKeys: string[]) {
  const scene = createScene(4)
  scene.fields.chapterMotion = chapterKeys.map((chapterKey) => ({
    chapterKey,
    turnDeg: 10,
    scale: 1,
  }))
  return scene
}

test('motion for a chapter the page has passes', () => {
  expect(
    sceneMotionRule(createSceneWithMotion(['hero']), toContext(['hero', 'ai'])),
  ).toEqual([])
})

test('motion for a chapter the page does not have blocks', () => {
  expect(
    sceneMotionRule(
      createSceneWithMotion(['hero', 'old']),
      toContext(['hero']),
    ),
  ).toEqual([
    {
      rule: 'scene-motion-chapter',
      severity: 'block',
      field: 'chapterMotion.old',
      locale: null,
      message: 'The page has no chapter "old"',
    },
  ])
})

test('a scene with no page to go with has nothing to check against', () => {
  expect(
    sceneMotionRule(createSceneWithMotion(['old']), toContext(null)),
  ).toEqual([])
})
