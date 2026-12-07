import type { BlockPose } from './block-pose'
import type { BlockSettings } from './block-settings'

/** The pointer across the viewport: -1 at the left/top edge, 1 at the right/bottom. */
export interface ViewportPointer {
  horizontal: number
  vertical: number
}

/** What moves the Block in one frame, besides its rest tilt. */
export interface BlockMotionState {
  scrollPose: BlockPose
  /** The reader's turn (drag, keyboard), snapped to a face once released. */
  turnYawDeg: number
  /** The tip of a drag in progress; 0 once released. */
  dragPitchDeg: number
  /** Undefined until a mouse moves over the page. */
  pointer: ViewportPointer | undefined
  /** After the first drag or turn the Block follows the pointer less. */
  hasBeenTurned: boolean
}

/** The settings a frame reads: the rest tilt and the pointer lean. */
export type BlockFrameSettings = Pick<
  BlockSettings,
  'tiltDeg' | 'pointerFollow'
>

/** How far the Block leans toward a pointer at the edge of the viewport. */
function toPointerLean(
  { isEnabled, yawDeg, pitchDeg, afterTurnDeg }: BlockSettings['pointerFollow'],
  hasBeenTurned: boolean,
) {
  if (!isEnabled) {
    return { yawDeg: 0, pitchDeg: 0 }
  }
  return hasBeenTurned
    ? {
        yawDeg: Math.min(yawDeg, afterTurnDeg),
        pitchDeg: Math.min(pitchDeg, afterTurnDeg),
      }
    : { yawDeg, pitchDeg }
}

/**
 * The CSS transform of the Block in one frame: the rest tilt (it leans back,
 * so the top cap shows), the scroll pose, the reader's turn and drag, and
 * the lean toward the pointer.
 */
export function toBlockTransform(
  {
    scrollPose,
    turnYawDeg,
    dragPitchDeg,
    pointer,
    hasBeenTurned,
  }: BlockMotionState,
  { tiltDeg, pointerFollow }: BlockFrameSettings,
): string {
  const lean = toPointerLean(pointerFollow, hasBeenTurned)
  const leanYawDeg = (pointer?.horizontal ?? 0) * lean.yawDeg
  const leanPitchDeg = (pointer?.vertical ?? 0) * lean.pitchDeg
  const pitchDeg = -tiltDeg + dragPitchDeg - leanPitchDeg
  const yawDeg = scrollPose.yawDeg + turnYawDeg + leanYawDeg
  return `rotateX(${String(pitchDeg)}deg) rotateY(${String(yawDeg)}deg) scale(${String(scrollPose.scale)})`
}
