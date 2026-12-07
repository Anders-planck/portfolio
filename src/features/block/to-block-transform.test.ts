import { expect, test } from 'vitest'

import { DEFAULT_BLOCK_SETTINGS } from './block-settings'
import { toBlockTransform } from './to-block-transform'

const SCROLL_POSE = { yawDeg: 40, scale: 0.8 }
const STILL = {
  scrollPose: SCROLL_POSE,
  turnYawDeg: 0,
  dragPitchDeg: 0,
  pointer: undefined,
  hasBeenTurned: false,
}

test('with no pointer and no turn the Block shows the scroll pose, tilted back', () => {
  expect(toBlockTransform(STILL, DEFAULT_BLOCK_SETTINGS)).toBe(
    'rotateX(-14deg) rotateY(40deg) scale(0.8)',
  )
})

test('a turn and a drag add to the scroll pose', () => {
  expect(
    toBlockTransform(
      { ...STILL, turnYawDeg: -90, dragPitchDeg: 10 },
      DEFAULT_BLOCK_SETTINGS,
    ),
  ).toBe('rotateX(-4deg) rotateY(-50deg) scale(0.8)')
})

test('the Block leans toward the pointer', () => {
  // The pointer at the right edge, level with the middle of the viewport.
  expect(
    toBlockTransform(
      { ...STILL, pointer: { horizontal: 1, vertical: 0 } },
      DEFAULT_BLOCK_SETTINGS,
    ),
  ).toBe('rotateX(-14deg) rotateY(70deg) scale(0.8)')
  // At the bottom edge it tips toward the reader.
  expect(
    toBlockTransform(
      { ...STILL, pointer: { horizontal: 0, vertical: 1 } },
      DEFAULT_BLOCK_SETTINGS,
    ),
  ).toBe('rotateX(-24deg) rotateY(40deg) scale(0.8)')
})

test('once the reader has turned the Block it leans at most the after-turn angle', () => {
  expect(
    toBlockTransform(
      {
        ...STILL,
        pointer: { horizontal: 1, vertical: 1 },
        hasBeenTurned: true,
      },
      DEFAULT_BLOCK_SETTINGS,
    ),
  ).toBe('rotateX(-20deg) rotateY(46deg) scale(0.8)')
})

test('the scene sets the rest tilt, and pointer follow can be off', () => {
  expect(
    toBlockTransform(
      { ...STILL, pointer: { horizontal: 1, vertical: 1 } },
      {
        tiltDeg: 7,
        pointerFollow: {
          ...DEFAULT_BLOCK_SETTINGS.pointerFollow,
          isEnabled: false,
        },
      },
    ),
  ).toBe('rotateX(-7deg) rotateY(40deg) scale(0.8)')
})
