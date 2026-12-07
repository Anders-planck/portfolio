import { expect, test } from 'vitest'

import { toSlabPose } from './to-slab-pose'

test('the centred slab faces front, fully visible and on top', () => {
  const pose = toSlabPose(0)
  expect(pose.opacity).toBe(1)
  expect(pose.isCentred).toBe(true)
  expect(pose.transform).toBe(
    'translate3d(0.00rem, 0, 0.00rem) rotateY(0.0deg)',
  )
  expect(pose.zIndex).toBeGreaterThan(toSlabPose(1).zIndex)
})

test('slabs either side spread out and turn toward the middle', () => {
  expect(toSlabPose(1).transform).toContain('translate3d(16.00rem')
  expect(toSlabPose(1).transform).toContain('rotateY(-24.0deg)')
  expect(toSlabPose(-1).transform).toContain('translate3d(-16.00rem')
  expect(toSlabPose(-1).transform).toContain('rotateY(24.0deg)')
})

test('a slab far from the middle is faded out and not centred', () => {
  expect(toSlabPose(1).isCentred).toBe(false)
  expect(toSlabPose(2).opacity).toBe(0)
  expect(toSlabPose(3).opacity).toBe(0)
})

test('a neighbour stays solid and one passing fades while it goes', () => {
  expect(toSlabPose(1).opacity).toBe(1)
  expect(toSlabPose(1.5).opacity).toBeCloseTo(0.5)
})

test('a slab turns no further than the limit', () => {
  expect(toSlabPose(5).transform).toContain('rotateY(-60.0deg)')
})
