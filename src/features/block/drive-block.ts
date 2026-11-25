import type { BlockPose } from './block-pose'
import type { BlockSettings } from './block-settings'
import {
  type BlockMotionState,
  toBlockTransform,
  type ViewportPointer,
} from './to-block-transform'
import { toFrontFaceIndex } from './to-front-face-index'
import { toTurnYawDegAtFace } from './to-turn-yaw-deg-at-face'
import { trackBlockDrag } from './track-block-drag'
import { watchOnScreen } from './watch-on-screen'

/** The two elements of a driven Block. */
export interface BlockElements {
  /** Takes the drag: the area around the Block. */
  dragArea: HTMLElement
  /** Turns: the element the faces sit on. */
  block: HTMLElement
}

export interface BlockDriveOptions {
  /** The pose the scroll gives the Block now; read once per frame. */
  readScrollPose: () => BlockPose
  /** The scene's settings now (tilt, pointer follow, drag); read when used. */
  readSettings: () => BlockSettings
  /** Called when another face comes to the front, never per frame otherwise. */
  onFrontFaceChange: (frontFaceIndex: number) => void
}

export interface BlockDrive {
  /** Brings the face `step` faces away to the front (keyboard ‹ ›). */
  turnByFaces: (step: number) => void
  stop: () => void
}

function toViewportPointerFromEvent(event: PointerEvent): ViewportPointer {
  return {
    horizontal: (event.clientX / window.innerWidth) * 2 - 1,
    vertical: (event.clientY / window.innerHeight) * 2 - 1,
  }
}

/**
 * Drives a Block: scroll turns it, a mouse makes it lean, a drag turns it
 * and snaps it to a face on release. Each frame writes the transform
 * straight to the element; nothing goes through React state, and
 * `onFrontFaceChange` fires only when the front face changes. Returns the
 * keyboard turn and the cleanup. One closure on purpose: draw, turn, lean
 * and drag share the same frame state.
 */
export function driveBlock(
  { dragArea, block }: BlockElements,
  { readScrollPose, readSettings, onFrontFaceChange }: BlockDriveOptions,
): BlockDrive {
  let pendingFrameId = 0
  let frontFaceIndex: number | undefined
  // Off screen (the Stage scrolled away) no frame is drawn.
  let isOnScreen = true
  const motion: Omit<BlockMotionState, 'scrollPose'> = {
    turnYawDeg: 0,
    dragPitchDeg: 0,
    pointer: undefined,
    hasBeenTurned: false,
  }

  const draw = () => {
    pendingFrameId = 0
    const scrollPose = readScrollPose()
    block.style.transform = toBlockTransform(
      { ...motion, scrollPose },
      readSettings(),
    )
    const front = toFrontFaceIndex(scrollPose.yawDeg + motion.turnYawDeg)
    if (front !== frontFaceIndex) {
      frontFaceIndex = front
      onFrontFaceChange(front)
    }
  }
  const scheduleDraw = () => {
    if (isOnScreen && pendingFrameId === 0) {
      pendingFrameId = requestAnimationFrame(draw)
    }
  }
  const turnToFace = (step: number) => {
    motion.turnYawDeg = toTurnYawDegAtFace(
      { scrollYawDeg: readScrollPose().yawDeg, turnYawDeg: motion.turnYawDeg },
      step,
    )
    motion.dragPitchDeg = 0
    motion.hasBeenTurned = true
    scheduleDraw()
  }
  const leanToPointer = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      motion.pointer = toViewportPointerFromEvent(event)
      scheduleDraw()
    }
  }
  const stopDragTracking = trackBlockDrag(
    { dragArea, block },
    {
      readTurnYawDeg: () => motion.turnYawDeg,
      readDragSettings: () => readSettings().drag,
      onDragMove: ({ turnYawDeg, dragPitchDeg }) => {
        motion.turnYawDeg = turnYawDeg
        motion.dragPitchDeg = dragPitchDeg
        scheduleDraw()
      },
      onDragEnd: () => {
        turnToFace(0)
      },
    },
  )

  const stopWatchingScreen = watchOnScreen(dragArea, (isVisible) => {
    isOnScreen = isVisible
    scheduleDraw()
  })
  window.addEventListener('scroll', scheduleDraw, { passive: true })
  window.addEventListener('resize', scheduleDraw, { passive: true })
  window.addEventListener('pointermove', leanToPointer, { passive: true })
  scheduleDraw()

  return {
    turnByFaces: turnToFace,
    stop: () => {
      stopDragTracking()
      stopWatchingScreen()
      window.removeEventListener('scroll', scheduleDraw)
      window.removeEventListener('resize', scheduleDraw)
      window.removeEventListener('pointermove', leanToPointer)
      cancelAnimationFrame(pendingFrameId)
      block.style.removeProperty('transform')
    },
  }
}
