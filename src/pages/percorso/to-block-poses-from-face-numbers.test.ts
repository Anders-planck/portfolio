import { expect, test } from 'vitest'

import { FRONT_BLOCK_POSE } from '../../features/block/block-pose'
import { toBlockPosesFromFaceNumbers } from './to-block-poses-from-face-numbers'

test('each step turns the Block to its face, the opening and the close holding the neighbours', () => {
  const poses = toBlockPosesFromFaceNumbers([2, 1])

  expect(poses.opening).toEqual(FRONT_BLOCK_POSE)
  expect(poses.milestones.map((pose) => pose.yawDeg)).toEqual([-90, 0])
  expect(poses.closing.yawDeg).toBe(0)
})

test('the Block takes the shorter way round between two faces', () => {
  // Face 4 is a quarter turn back from face 1, not three quarters forward.
  const poses = toBlockPosesFromFaceNumbers([1, 4])

  expect(poses.milestones.map((pose) => pose.yawDeg)).toEqual([0, 90])
})

test('the closing chapter shrinks the Block', () => {
  expect(toBlockPosesFromFaceNumbers([1]).closing.scale).toBeLessThan(1)
})

test('with no step the Block stays on its first face', () => {
  const poses = toBlockPosesFromFaceNumbers([])

  expect(poses.milestones).toEqual([])
  expect(poses.closing.yawDeg).toBe(0)
})
