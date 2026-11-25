/**
 * How a Block looks and moves, as the scene publishes it (cms-scena). Sizes
 * and perspectives are steps of the theme's scales, not free lengths.
 */
export interface BlockSettings {
  size: 'small' | 'medium' | 'large'
  /** Steps of the theme's perspective scale, nearest first. */
  perspective: 'normal' | 'midrange' | 'distant'
  /** How far the Block leans back at rest. */
  tiltDeg: 0 | 7 | 14 | 21 | 28
  drag: {
    isEnabled: boolean
    /** The most a drag tips the Block up or down. */
    pitchLimitDeg: number
  }
  pointerFollow: {
    isEnabled: boolean
    /** How far the Block leans toward a pointer at the viewport's edge. */
    yawDeg: number
    pitchDeg: number
    /** The most it leans once the reader has turned it. */
    afterTurnDeg: number
  }
}

/** The mockup's Block (Home, cms-scena), for pages without a scene. */
export const DEFAULT_BLOCK_SETTINGS: BlockSettings = {
  size: 'medium',
  perspective: 'distant',
  tiltDeg: 14,
  drag: { isEnabled: true, pitchLimitDeg: 20 },
  pointerFollow: { isEnabled: true, yawDeg: 30, pitchDeg: 10, afterTurnDeg: 6 },
}
