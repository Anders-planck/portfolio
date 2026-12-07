/** Where a slab sits around the centred one. */
export interface SlabPose {
  transform: string
  opacity: number
  zIndex: number
  /** The slab at the middle: its details show. */
  isCentred: boolean
}

/** Gap between slab centres, and how far a slab sinks per step away. */
const STEP_REM = 16
const SINK_REM = 8
const TURN_DEG = 24
const MAX_TURN_DEG = 60
const FADE_PER_STEP = 0.35
const CENTRED_WITHIN = 0.5

/**
 * The pose of a slab `offset` places from the middle (negative: before it):
 * the row spreads sideways, sinks back and turns toward the middle, and
 * fades out a few places away. Written to the element, never through
 * React state.
 */
export function toSlabPose(offset: number): SlabPose {
  const distance = Math.abs(offset)
  const turn = Math.min(
    Math.max(-offset * TURN_DEG, -MAX_TURN_DEG),
    MAX_TURN_DEG,
  )
  return {
    transform: `translate3d(${(offset * STEP_REM).toFixed(2)}rem, 0, ${(-distance * SINK_REM).toFixed(2)}rem) rotateY(${turn.toFixed(1)}deg)`,
    opacity: Math.max(0, 1 - distance * FADE_PER_STEP),
    zIndex: Math.round(100 - distance * 10),
    isCentred: distance < CENTRED_WITHIN,
  }
}
