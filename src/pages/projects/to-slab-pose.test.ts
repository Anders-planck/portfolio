import { expect, test } from 'vitest'

import { toSlabPose } from './to-slab-pose'

test('the centred slab faces front, lifted and on top', () => {
  const pose = toSlabPose(0)
  expect(pose.opacity).toBe(1)
  expect(pose.isCentred).toBe(true)
  expect(pose.filter).toBe('')
  expect(pose.transform).toBe(
    'translateX(0.00rem) translateZ(3.00rem) rotateY(0.0deg) translateY(0rem)',
  )
  expect(pose.zIndex).toBeGreaterThan(toSlabPose(1).zIndex)
})

test('slabs either side spread out, sink, turn and lose colour', () => {
  expect(toSlabPose(1).transform).toBe(
    'translateX(16.00rem) translateZ(-9.00rem) rotateY(-32.0deg) translateY(0rem)',
  )
  expect(toSlabPose(-1).transform).toContain('translateX(-16.00rem)')
  expect(toSlabPose(-1).transform).toContain('rotateY(32.0deg)')
  expect(toSlabPose(2).filter).toBe('saturate(0.50)')
  expect(toSlabPose(5).filter).toBe('saturate(0.30)')
})

test('a hovered slab comes forward and mostly faces the reader', () => {
  expect(toSlabPose(1, true).transform).toBe(
    'translateX(16.00rem) translateZ(-5.00rem) rotateY(-9.6deg) translateY(-0.8rem)',
  )
  expect(toSlabPose(1, true).filter).toBe('')
})

test('a slab is solid up to 3.2 places away, then gone', () => {
  expect(toSlabPose(3.2).opacity).toBe(1)
  expect(toSlabPose(3.3).opacity).toBe(0)
})

test('a slab turns no further than the limit', () => {
  expect(toSlabPose(5).transform).toContain('rotateY(-55.0deg)')
})
