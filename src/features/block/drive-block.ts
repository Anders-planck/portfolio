import type { BlockSettings } from './block-settings'
import {
  type PartFrame,
  type PosedChapter,
  RESTING_MOTION,
  type SceneFrame,
  type SceneMotion,
  toChapterPhase,
  toSceneFrame,
  type ViewportPointer,
} from './to-scene-frame'
import { toTurnYawDegAtFace } from './to-turn-yaw-deg-at-face'
import { trackBlockDrag } from './track-block-drag'
import { watchOnScreen } from './watch-on-screen'
import { writeLayerStack } from './write-layer-stack'

/** What a drag over the Block does to the visitor's turn. */
function toDragHandlers(
  motion: SceneMotion,
  {
    readSettings,
    scheduleDraw,
    turnToFace,
  }: {
    readSettings: () => BlockSettings
    scheduleDraw: () => void
    turnToFace: (step: number) => void
  },
) {
  return {
    readTurnYawDeg: () => motion.turnYawDeg,
    readDragSettings: () => readSettings().drag,
    onDragMove: ({
      turnYawDeg,
      dragPitchDeg,
    }: {
      turnYawDeg: number
      dragPitchDeg: number
    }) => {
      motion.turnYawDeg = turnYawDeg
      motion.dragPitchDeg = dragPitchDeg
      // The mockups lean less from the press on, not only after release.
      motion.hasBeenTurned = true
      scheduleDraw()
    },
    onDragEnd: () => {
      turnToFace(0)
    },
  }
}

/** Points at a slab of the gallery or a layer of the opened Block. */
function toHovers(motion: SceneMotion, scheduleDraw: () => void) {
  return {
    hoverSlab: (slabIndex: number | undefined) => {
      motion.hoveredSlabIndex = slabIndex
      scheduleDraw()
    },
    hoverLayer: (layerIndex: number | undefined) => {
      motion.hoveredLayerIndex = layerIndex
      scheduleDraw()
    },
  }
}

/** Watches what moves the Block besides a drag; returns how to stop. */
function watchViewport(
  dragArea: HTMLElement,
  {
    onVisibilityChange,
    onChange,
    onPointerMove,
  }: {
    onVisibilityChange: (isVisible: boolean) => void
    onChange: () => void
    onPointerMove: (event: PointerEvent) => void
  },
): () => void {
  const stopWatchingScreen = watchOnScreen(dragArea, onVisibilityChange)
  window.addEventListener('scroll', onChange, { passive: true })
  window.addEventListener('resize', onChange, { passive: true })
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  return () => {
    stopWatchingScreen()
    window.removeEventListener('scroll', onChange)
    window.removeEventListener('resize', onChange)
    window.removeEventListener('pointermove', onPointerMove)
  }
}

/** The visitor's turn, undone. */
const RESTED_TURN = {
  turnYawDeg: 0,
  dragPitchDeg: 0,
}

/**
 * A new chapter starts at rest. The layer pointed at rests when the opened
 * Block is left, not when it is reached: a row can be focused by Tab before
 * its chapter arrives.
 */
function restOnNewChapter(
  motion: SceneMotion,
  leftChapter: PosedChapter | undefined,
  onLayerRest: (() => void) | undefined,
) {
  Object.assign(motion, RESTED_TURN)
  if (leftChapter?.blockPose.arrangement === 'layers') {
    motion.hoveredLayerIndex = undefined
    onLayerRest?.()
  }
}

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
  /** The stack an opened Block shows, and its layers; none but on a project. */
  readStack: () => HTMLElement | null
  readLayers: () => readonly (HTMLElement | null)[]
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
  /** Called when leaving the opened Block puts its pointed layer back. */
  onLayerRest?: () => void
}

export interface BlockDrive {
  /** Brings the face `step` faces away to the front (keyboard ‹ ›). */
  turnByFaces: (step: number) => void
  /** Lifts the gallery slab under the pointer; undefined puts it back. */
  hoverSlab: (slabIndex: number | undefined) => void
  /** Brings a layer of the opened Block forward; undefined puts it back. */
  hoverLayer: (layerIndex: number | undefined) => void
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

/** Everything the drive writes to. */
function readParts(elements: BlockElements) {
  return [
    elements.stage,
    elements.block,
    elements.readStack(),
    ...elements.readFaces(),
    ...elements.readCaps(),
    ...elements.readLayers(),
  ]
}

/** Takes back everything the drive wrote. */
function clearParts(elements: BlockElements) {
  delete elements.block.dataset.driven
  readParts(elements).forEach((element) => {
    clearPart(element)
    element?.style.removeProperty('transition')
  })
}

/**
 * The first frame is where the Block already is, or where the scroll has it:
 * no easing into it. The parts ease again once that frame has been painted
 * (two frames on, past what React renders for it). Returns how to cancel.
 */
function holdStill(elements: BlockElements): () => void {
  const parts = readParts(elements)
  parts.forEach((element) => {
    element?.style.setProperty('transition', 'none')
  })
  let frameId = requestAnimationFrame(() => {
    frameId = requestAnimationFrame(() => {
      parts.forEach((element) => {
        element?.style.removeProperty('transition')
      })
    })
  })
  return () => {
    cancelAnimationFrame(frameId)
  }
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
  const motion: SceneMotion = { ...RESTING_MOTION }

  const announced: Announced = {}
  let cancelHold: (() => void) | undefined
  const draw = () => {
    pendingFrameId = 0
    const chapters = readChapters()
    if (chapters.length === 0) {
      return
    }
    const progress = readProgress()
    const settings = readSettings()
    const { chapterIndex } = toChapterPhase(progress, chapters)
    const leftIndex = announced.chapterIndex
    const isNewChapter = leftIndex !== undefined && chapterIndex !== leftIndex
    if (isNewChapter && settings.isTurnResetOnChapter === true) {
      restOnNewChapter(motion, chapters[leftIndex], listeners.onLayerRest)
    }
    const frame = toSceneFrame({ progress, chapters, settings, motion })
    scrollYawDeg = frame.scrollYawDeg
    cancelHold ??= holdStill(elements)
    writeFrame(elements, frame)
    block.dataset.driven = ''
    writeLayerStack(
      { stack: elements.readStack(), layers: elements.readLayers() },
      frame,
      { motion, isFollowingPointer: settings.pointerFollow.isEnabled },
    )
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
  const leanToPointer = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      motion.pointer = toViewportPointerFromEvent(event)
      scheduleDraw()
    }
  }
  const stopDragTracking = trackBlockDrag(
    { dragArea, block },
    toDragHandlers(motion, { readSettings, scheduleDraw, turnToFace }),
  )
  const stopWatching = watchViewport(dragArea, {
    onVisibilityChange: (isVisible) => {
      isOnScreen = isVisible
      scheduleDraw()
    },
    onChange: scheduleDraw,
    onPointerMove: leanToPointer,
  })
  scheduleDraw()

  return {
    turnByFaces: turnToFace,
    ...toHovers(motion, scheduleDraw),
    stop: () => {
      stopDragTracking()
      stopWatching()
      cancelAnimationFrame(pendingFrameId)
      cancelHold?.()
      clearParts(elements)
    },
  }
}
