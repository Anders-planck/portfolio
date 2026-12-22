/** Where a slab sits around the centred one. */
export interface SlabPose {
  transform: string
  opacity: number
  /** Slabs away from the middle lose colour. */
  filter: string
  zIndex: number
  /** The slab at the middle: its details show. */
  isCentred: boolean
}

/** The gap between slab centres and the air around the middle one (mockup Lavori). */
const STEP_REM = 13
const MIDDLE_AIR_REM = 3
const SINK_REM = 9
const LIFT_REM = 3
const HOVER_LIFT_REM = 4
const HOVER_RISE_REM = 0.8
const TURN_DEG = 32
const MAX_TURN_DEG = 55
const HOVER_TURN_SHARE = 0.3
/** Slabs further than this from the middle are gone. */
const GONE_PAST = 3.2
const CENTRED_WITHIN = 0.5

/**
 * The pose of a slab `offset` places from the middle (negative: before it),
 * as the mockup Lavori computes it: the row spreads sideways, sinks back and
 * turns toward the middle; a hovered slab comes forward and faces the
 * reader. Written to the element, never through React state.
 */
export function toSlabPose(offset: number, isHovered = false): SlabPose {
  const distance = Math.abs(offset)
  const isCentred = distance < CENTRED_WITHIN
  const turn = Math.min(
    Math.max(-offset * TURN_DEG, -MAX_TURN_DEG),
    MAX_TURN_DEG,
  )
  const shiftX = offset * STEP_REM + Math.sign(offset) * MIDDLE_AIR_REM
  const shiftZ =
    -distance * SINK_REM +
    (isHovered ? HOVER_LIFT_REM : 0) +
    (isCentred ? LIFT_REM : 0)
  const rotation = isHovered ? turn * HOVER_TURN_SHARE : turn
  const rise = isHovered ? -HOVER_RISE_REM : 0
  return {
    transform: `translateX(${shiftX.toFixed(2)}rem) translateZ(${shiftZ.toFixed(2)}rem) rotateY(${rotation.toFixed(1)}deg) translateY(${String(rise)}rem)`,
    opacity: distance > GONE_PAST ? 0 : 1,
    filter:
      isCentred || isHovered
        ? ''
        : `saturate(${Math.max(0.3, 1 - distance * 0.25).toFixed(2)})`,
    zIndex: Math.round(100 - distance * 10),
    isCentred,
  }
}
