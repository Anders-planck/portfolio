import { expect, test } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { DEFAULT_MOTION_KNOBS, toMotionKnobsFromMotion } from './motion-knobs'

test('the default motion gives the default knobs', () => {
  expect(toMotionKnobsFromMotion(createAppearance().motion)).toEqual(
    DEFAULT_MOTION_KNOBS,
  )
})

test('tempo scales the stagger and the line delay like every theme duration', () => {
  const slow = toMotionKnobsFromMotion(
    createAppearance({ motion: { tempo: 1.5 } }).motion,
  )
  expect(slow.staggerDelayMs).toBe(DEFAULT_MOTION_KNOBS.staggerDelayMs * 1.5)
  expect(slow.lineDelayMs).toBe(DEFAULT_MOTION_KNOBS.lineDelayMs * 1.5)
  expect(slow.entryDistancePx).toBe(DEFAULT_MOTION_KNOBS.entryDistancePx)
})

test('the cursor, magnetic and tilt params reach the knobs', () => {
  const { motion } = createAppearance({
    motion: {
      cursor: {
        isEnabled: false,
        ringInertia: 0.5,
        ringDiameterPx: 40,
        linkDiameterPx: 60,
        labelDiameterPx: 90,
      },
      magnetic: { radiusPx: 100, strength: 0.6, textStrength: 0.2 },
      cardTilt: { pitchDeg: 3, yawDeg: 4 },
    },
  })
  expect(toMotionKnobsFromMotion(motion)).toMatchObject({
    isCursorEnabled: false,
    ringInertia: 0.5,
    ringDiameterPx: 40,
    magneticRadiusPx: 100,
    magneticStrength: 0.6,
    magneticTextStrength: 0.2,
    cardTiltPitchDeg: 3,
    cardTiltYawDeg: 4,
  })
})
