import type { BlockSettings } from './block-settings'
import {
  type PartFrame,
  type PosedChapter,
  type SceneFrame,
  type SceneMotion,
  toSceneFrame,
  type ViewportPointer,
} from './to-scene-frame'
import { toTurnYawDegAtFace } from './to-turn-yaw-deg-at-face'
import { trackBlockDrag } from './track-block-drag'
import { watchOnScreen } from './watch-on-screen'

/** The elements of a driven Block. */
export interface BlockElements {
  /** Takes the drag: the area around the Block. */
  dragArea: HTMLElement
  /** Turns: the element the faces sit on. */
  block: HTMLElement
  /** Carries the Block and what sits under it; the stage moves as a whole. */
  stage: HTMLElement
  /** The slots' elements now (a slot's element is swapped by its arrangement). */
  readFaces: () => readonly (HTMLElement | null)[]
  readCaps: () => readonly (HTMLElement | null)[]
}

export interface BlockDriveOptions {
  /** How far through the Stage the scroll is now (0–1); read once per frame. */
  readProgress: () => number
  /** The chapters now, with the poses they hold; read once per frame. */
  readChapters: () => readonly PosedChapter[]
  /** The scene's settings now (tilt, pointer follow, drag); read when used. */
  readSettings: () => BlockSettings
  /** Called when another face comes to the front, never per frame otherwise. */
  onFrontFaceChange: (frontFaceIndex: number) => void
  /** Called when the scroll enters another chapter, never per frame otherwise. */
  onChapterChange: (chapterIndex: number) => void
  /** Called when the scroll progress rounds to another whole percent. */
  onProgressPercent?: (percent: number) => void
}

export interface BlockDrive {
  /** Brings the face `step` faces away to the front (keyboard ‹ ›). */
  turnByFaces: (step: number) => void
  /** Lifts the gallery slab under the pointer; undefined puts it back. */
  hoverSlab: (slabIndex: number | undefined) => void
  stop: () => void
}

function toViewportPointerFromEvent(event: PointerEvent): ViewportPointer {
  return {
    horizontal: (event.clientX / window.innerWidth) * 2 - 1,
    vertical: (event.clientY / window.innerHeight) * 2 - 1,
  }
}

function writePart(element: HTMLElement | null | undefined, frame: PartFrame) {
  if (element === null || element === undefined) {
    return
  }
  element.style.transform = frame.transform
  element.style.opacity = String(frame.opacity)
}

/** What the drive has told its listeners so far. */
interface Announced {
  progressPercent?: number
  chapterIndex?: number
  frontFaceIndex?: number
}

/** Tells the listeners what changed in a frame: never what stayed. */
function announceChanges(
  announced: Announced,
  { progress, frame }: { progress: number; frame: SceneFrame },
  {
    onFrontFaceChange,
    onChapterChange,
    onProgressPercent,
  }: Pick<
    BlockDriveOptions,
    'onFrontFaceChange' | 'onChapterChange' | 'onProgressPercent'
  >,
) {
  const percent = Math.round(progress * 100)
  if (percent !== announced.progressPercent) {
    announced.progressPercent = percent
    onProgressPercent?.(percent)
  }
  if (frame.chapterIndex !== announced.chapterIndex) {
    announced.chapterIndex = frame.chapterIndex
    onChapterChange(frame.chapterIndex)
  }
  if (frame.frontFaceIndex !== announced.frontFaceIndex) {
    announced.frontFaceIndex = frame.frontFaceIndex
    onFrontFaceChange(frame.frontFaceIndex)
  }
}

function clearPart(element: HTMLElement | null | undefined) {
  element?.style.removeProperty('transform')
  element?.style.removeProperty('opacity')
}

function writeFrame(
  { block, stage, readFaces, readCaps }: BlockElements,
  frame: SceneFrame,
) {
  stage.style.transform = frame.stageTransform
  block.style.transform = frame.blockTransform
  const faces = readFaces()
  frame.faces.forEach((part, slotIndex) => {
    writePart(faces[slotIndex], part)
  })
  const caps = readCaps()
  frame.caps.forEach((part, capIndex) => {
    writePart(caps[capIndex], part)
  })
}

/**
 * Drives a Block: scroll moves its stage and its parts, a mouse makes it
 * lean, a drag turns it and snaps it to a face on release. Each frame
 * writes the transforms straight to the elements; nothing goes through
 * React state, and the callbacks fire only when the chapter or the front
 * face changes. Returns the keyboard turn, the slab hover and the cleanup.
 * One closure on purpose: draw, turn, lean and drag share the same frame
 * state.
 */
export function driveBlock(
  elements: BlockElements,
  { readProgress, readChapters, readSettings, ...listeners }: BlockDriveOptions,
): BlockDrive {
  const { dragArea, block } = elements
  let pendingFrameId = 0
  let scrollYawDeg = 0
  // Off screen (the Stage scrolled away) no frame is drawn.
  let isOnScreen = true
  const motion: SceneMotion = {
    turnYawDeg: 0,
    dragPitchDeg: 0,
    pointer: undefined,
    hasBeenTurned: false,
    hoveredSlabIndex: undefined,
  }

  const announced: Announced = {}
  const draw = () => {
    pendingFrameId = 0
    const chapters = readChapters()
    if (chapters.length === 0) {
      return
    }
    const progress = readProgress()
    const frame = toSceneFrame({
      progress,
      chapters,
      settings: readSettings(),
      motion,
    })
    scrollYawDeg = frame.scrollYawDeg
    writeFrame(elements, frame)
    announceChanges(announced, { progress, frame }, listeners)
  }
  const scheduleDraw = () => {
    if (isOnScreen && pendingFrameId === 0) {
      pendingFrameId = requestAnimationFrame(draw)
    }
  }
  const turnToFace = (step: number) => {
    motion.turnYawDeg = toTurnYawDegAtFace(
      { scrollYawDeg, turnYawDeg: motion.turnYawDeg },
      step,
    )
    motion.dragPitchDeg = 0
    motion.hasBeenTurned = true
    scheduleDraw()
  }
  const hoverSlab = (slabIndex: number | undefined) => {
    motion.hoveredSlabIndex = slabIndex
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
        // The mockups lean less from the press on, not only after release.
        motion.hasBeenTurned = true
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
    hoverSlab,
    stop: () => {
      stopDragTracking()
      stopWatchingScreen()
      window.removeEventListener('scroll', scheduleDraw)
      window.removeEventListener('resize', scheduleDraw)
      window.removeEventListener('pointermove', leanToPointer)
      cancelAnimationFrame(pendingFrameId)
      clearPart(elements.stage)
      clearPart(block)
      elements.readFaces().forEach(clearPart)
      elements.readCaps().forEach(clearPart)
    },
  }
}
