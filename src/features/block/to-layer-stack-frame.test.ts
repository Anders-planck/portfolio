import { describe, expect, test } from 'vitest'

import { toLayerStackFrame } from './to-layer-stack-frame'

const STILL = {
  pointer: undefined,
  turnYawDeg: 0,
  dragPitchDeg: 0,
  hoveredLayerIndex: undefined,
}
const frameAt = (share: number, motion = {}, isOpen = true) =>
  toLayerStackFrame({
    isOpen,
    share,
    layerCount: 4,
    motion: { ...STILL, ...motion },
    isFollowingPointer: true,
  })

describe('the stack of layers', () => {
  test('is closed outside its chapter and as the chapter starts', () => {
    expect(frameAt(0.5, {}, false).layerTransforms[0]).toBe(
      'translateY(-5.75rem) translateZ(0rem)',
    )
    expect(frameAt(0).layerTransforms).toEqual(
      frameAt(0.5, {}, false).layerTransforms,
    )
  })

  test('has its layers apart in the middle of its chapter', () => {
    expect(frameAt(0.5).layerTransforms).toEqual([
      'translateY(-8.600000000000001rem) translateZ(0rem)',
      'translateY(-3.7rem) translateZ(0rem)',
      'translateY(1.2000000000000002rem) translateZ(0rem)',
      'translateY(6.1000000000000005rem) translateZ(0rem)',
    ])
  })

  test('brings the pointed layer forward', () => {
    expect(frameAt(0.5, { hoveredLayerIndex: 1 }).layerTransforms[1]).toBe(
      'translateY(-3.7rem) translateZ(2rem)',
    )
  })

  test('turns only a little with a drag, and leans toward the pointer', () => {
    expect(frameAt(0.5, { turnYawDeg: 90 }).stackTransform).toBe(
      'rotateX(-24deg) rotateY(52deg)',
    )
    expect(
      frameAt(0.5, { pointer: { horizontal: 1, vertical: -1 } }).stackTransform,
    ).toBe('rotateX(-21deg) rotateY(38deg)')
  })
})
