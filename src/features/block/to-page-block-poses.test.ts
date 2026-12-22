import { expect, test } from 'vitest'

import { BLOCK_REST_YAW_DEG } from './block-pose'
import { toPageBlockPoses } from './to-page-block-poses'

/** The yaw the Block shows at the middle of a linear chapter. */
const toMiddleYawDeg = (pose: { yawDeg: number; turnDeg: number }) =>
  BLOCK_REST_YAW_DEG + pose.yawDeg + pose.turnDeg / 2

test('each chapter shows its face at its middle', () => {
  const { chapters } = toPageBlockPoses([0, 1, 2, 3])

  expect(chapters.map(toMiddleYawDeg)).toEqual([0, -90, -180, -270])
})

test('the Block takes the shorter way round between two faces', () => {
  // Face 4 is a quarter turn back from face 1, not three quarters forward.
  const { chapters } = toPageBlockPoses([0, 3])

  expect(chapters.map(toMiddleYawDeg)).toEqual([0, 90])
})

test('the opening unwinds to the first face and the close turns on, smaller', () => {
  const { opening, closing } = toPageBlockPoses([0, 1, 2, 3])

  expect(BLOCK_REST_YAW_DEG + opening.yawDeg).toBe(40)
  expect(BLOCK_REST_YAW_DEG + opening.yawDeg + opening.turnDeg).toBe(0)
  expect(BLOCK_REST_YAW_DEG + closing.yawDeg).toBe(-270)
  expect(closing.turnDeg).toBe(-70)
  expect(closing.scale).toBeLessThan(1)
})

test('with no chapter the close keeps the first face', () => {
  const poses = toPageBlockPoses([])

  expect(poses.chapters).toEqual([])
  expect(BLOCK_REST_YAW_DEG + poses.closing.yawDeg).toBe(0)
})
