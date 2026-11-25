import type { ReadyHome } from '../../entities/home/home-query-options'

/**
 * How a Block looks and moves, as a scene publishes it (cms-scena): the
 * shape `home.getPublished` sends. Sizes and perspectives are steps of the
 * theme's scales, not free lengths.
 */
export type BlockSettings = ReadyHome['block']

/** The mockup's Block (Home, cms-scena), for pages without a scene. */
export const DEFAULT_BLOCK_SETTINGS: BlockSettings = {
  size: 'medium',
  perspective: 'distant',
  tiltDeg: 14,
  drag: { isEnabled: true, pitchLimitDeg: 20 },
  pointerFollow: { isEnabled: true, yawDeg: 30, pitchDeg: 10, afterTurnDeg: 6 },
}
