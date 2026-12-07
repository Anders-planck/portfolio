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
/** Slabs up to this far from the middle are fully visible. */
const SOLID_WITHIN = 1
/** Past it, a slab is gone after this many more places. */
const FADE_OVER = 1
const CENTRED_WITHIN = 0.5

/**
 * The pose of a slab `offset` places from the middle (negative: before it):
 * the row spreads sideways, sinks back and turns toward the middle, and
 * fades out between one and two places away (at rest a slab is solid or
 * gone, never half faded, so its text keeps its contrast). Written to the element, never through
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
    opacity: Math.min(
      1,
      Math.max(0, 1 - (distance - SOLID_WITHIN) / FADE_OVER),
    ),
    zIndex: Math.round(100 - distance * 10),
    isCentred: distance < CENTRED_WITHIN,
  }
}
