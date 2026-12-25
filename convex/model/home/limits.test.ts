import { expect, test } from 'vitest'

import { HOME_EDITOR_LIMITS } from './limits'

test('the editors offer every step the validators allow, in their order', () => {
  expect(HOME_EDITOR_LIMITS.scene.tiltsDeg).toEqual([0, 7, 14, 21, 28])
  expect(HOME_EDITOR_LIMITS.chapterSources).toEqual([
    'profile',
    'faces',
    'projects',
    'page',
    'milestones',
    'contacts',
  ])
})

test('the gallery size and the share range are the ones saving uses', () => {
  expect(HOME_EDITOR_LIMITS.slabCount).toBe(5)
  expect(HOME_EDITOR_LIMITS.scrollShare).toEqual({ min: 1, max: 100 })
})

test('a chapter’s eyebrow and index name take the limit saving uses', () => {
  expect(HOME_EDITOR_LIMITS.chapterLabelMaxLength).toBe(24)
})

test('the motion inputs step by the limits, not by numbers of their own', () => {
  expect(HOME_EDITOR_LIMITS.scene.turnDeg.step).toBe(5)
  expect(HOME_EDITOR_LIMITS.scene.scale.step).toBe(0.01)
})
