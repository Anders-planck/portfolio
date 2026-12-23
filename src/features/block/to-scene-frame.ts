import {
  BLOCK_REST_YAW_DEG,
  type BlockArrangement,
  type BlockPose,
} from './block-pose'
import type { BlockSettings } from './block-settings'
import { BLOCK_SIZES_REM } from './block-size'
import { toFrontFaceIndex } from './to-front-face-index'

/** The Block's four faces and the fifth slab only the gallery shows. */
export const FACE_SLOT_COUNT = 5
const FIFTH_SLOT_INDEX = 4
const SLOT_COUNT_BESIDE_MIDDLE = 2

/**
 * How the `disassemble` arrangement pulls the Block apart by the end of its
 * chapter (mockup Home, "Scorri per smontare il blocco"): the Block tips
 * back further, the faces move out and spin, the caps move out and fade.
 */
const DISASSEMBLY = {
  extraTiltDeg: 10,
  faceDistanceRem: 9,
  faceSpinDeg: 8,
  capDistanceRem: 8,
}

/**
 * How the `gallery` arrangement lays the faces out as slabs: side by side,
 * each turned a little away from the middle, drifting across the chapter; the
 * pointer tilts the row a little; a hovered slab steps forward.
 */
const GALLERY = {
  slabSpacingRem: 13.5,
  slabTurnDeg: 7,
  driftRem: 6,
  leanPitchDeg: 6,
  leanYawDeg: 10,
  hoverLiftRem: 1,
  hoverDepthRem: 5,
}

/** The fifth slot, out of the gallery, sits in the middle, small and clear. */
const HIDDEN_SLOT_SCALE = 0.6

/** A scroll position this close under a chapter's start (a few pixels: sections are laid out in whole pixels) counts as inside it. */
const CHAPTER_EDGE_TOLERANCE = 1e-3

/** A chapter's place on the scroll of the Stage, with the pose it holds. */
export interface PosedChapter {
  scrollRangeStart: number
  scrollRangeEnd: number
  blockPose: BlockPose
}

/** The pointer across the viewport: -1 at the left/top edge, 1 at the right/bottom. */
export interface ViewportPointer {
  horizontal: number
  vertical: number
}

/** What moves the Block besides the scroll. */
export interface SceneMotion {
  /** The reader's turn (drag, keyboard), snapped to a face once released. */
  turnYawDeg: number
  /** The tip of a drag in progress; 0 once released. */
  dragPitchDeg: number
  /** Undefined until a mouse moves over the page. */
  pointer: ViewportPointer | undefined
  /** After the first drag or turn the Block follows the pointer less. */
  hasBeenTurned: boolean
  /** The gallery slab the pointer is over, if any. */
  hoveredSlabIndex: number | undefined
  /** The layer of an opened Block pointed at, on it or in the list. */
  hoveredLayerIndex: number | undefined
}

/** Nothing but the scroll moves the Block: how every visit starts. */
export const RESTING_MOTION: Readonly<SceneMotion> = {
  turnYawDeg: 0,
  dragPitchDeg: 0,
  pointer: undefined,
  hasBeenTurned: false,
  hoveredSlabIndex: undefined,
  hoveredLayerIndex: undefined,
}

/** What one part of the Block is, in one frame. */
export interface PartFrame {
  transform: string
  opacity: number
}

export interface SceneFrame {
  chapterIndex: number
  arrangement: BlockArrangement
  /** How far through its chapter the scroll is (0–1). */
  share: number
  stageTransform: string
  blockTransform: string
  /** One per slot: the four faces, then the slab only the gallery shows. */
  faces: PartFrame[]
  /** The cap on top and the cap below. */
  caps: [PartFrame, PartFrame]
  /** The turn the scroll gives the Block, rest turn included. */
  scrollYawDeg: number
  /** The face at the front, from the turn without the pointer's lean. */
  frontFaceIndex: number
}

/** The chapter share eased out, as the Block moves through a chapter. */
export function ease(share: number): number {
  return 1 - (1 - share) ** 3
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value))
}

/**
 * The chapter a scroll progress (0–1) is in and how far through it (0–1).
 * A chapter starts where the one before it ends; before the first and after
 * the last, those hold.
 */
export function toChapterPhase(
  progress: number,
  chapters: readonly Pick<
    PosedChapter,
    'scrollRangeStart' | 'scrollRangeEnd'
  >[],
): { chapterIndex: number; share: number } {
  const chapterIndex = chapters.reduce(
    (found, { scrollRangeStart }, index) =>
      progress >= scrollRangeStart - CHAPTER_EDGE_TOLERANCE ? index : found,
    0,
  )
  const chapter = chapters[chapterIndex]
  if (chapter === undefined) {
    return { chapterIndex: 0, share: 0 }
  }
  const length = chapter.scrollRangeEnd - chapter.scrollRangeStart
  return {
    chapterIndex,
    share:
      length > 0 ? clamp((progress - chapter.scrollRangeStart) / length) : 0,
  }
}

/** The mockup leans less in pitch than in yaw after a turn (4° to 6°). */
const AFTER_TURN_PITCH_SHARE = 2 / 3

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
        pitchDeg: Math.min(pitchDeg, afterTurnDeg * AFTER_TURN_PITCH_SHARE),
      }
    : { yawDeg, pitchDeg }
}

function toRem(value: number): string {
  return `${String(value)}rem`
}

function toDeg(value: number): string {
  return `${String(value)}deg`
}

/** The turn the chapter has made at `share`, from where the Block rests. */
function toTurnYawDeg(pose: BlockPose, share: number): number {
  const turned = pose.turnEasing === 'out' ? ease(share) : share
  return BLOCK_REST_YAW_DEG + pose.yawDeg + pose.turnDeg * turned
}

function toBlockTransform(
  {
    arrangement,
    pose,
    share,
  }: { arrangement: BlockArrangement; pose: BlockPose; share: number },
  { tiltDeg, pointerFollow }: Pick<BlockSettings, 'tiltDeg' | 'pointerFollow'>,
  motion: SceneMotion,
): string {
  const horizontal = motion.pointer?.horizontal ?? 0
  const vertical = motion.pointer?.vertical ?? 0
  if (arrangement === 'gallery') {
    return `rotateX(${toDeg(-vertical * GALLERY.leanPitchDeg)}) rotateY(${toDeg(horizontal * GALLERY.leanYawDeg)})`
  }
  const lean = toPointerLean(pointerFollow, motion.hasBeenTurned)
  const isDisassembling = arrangement === 'disassemble'
  const pitchDeg =
    -tiltDeg -
    (isDisassembling ? DISASSEMBLY.extraTiltDeg * share : 0) -
    vertical * lean.pitchDeg +
    motion.dragPitchDeg
  const yawDeg =
    toTurnYawDeg(pose, share) + horizontal * lean.yawDeg + motion.turnYawDeg
  const scale = isDisassembling
    ? 1 - (1 - pose.scale) * ease(share)
    : pose.scale
  return `rotateX(${toDeg(pitchDeg)}) rotateY(${toDeg(yawDeg)}) scale(${String(scale)})`
}

function toFaceFrame(
  slotIndex: number,
  {
    arrangement,
    share,
    faceDistanceRem,
  }: { arrangement: BlockArrangement; share: number; faceDistanceRem: number },
  hoveredSlabIndex: number | undefined,
): PartFrame {
  if (arrangement === 'gallery') {
    const isHovered = hoveredSlabIndex === slotIndex
    const fromMiddle = slotIndex - SLOT_COUNT_BESIDE_MIDDLE
    const drift = GALLERY.driftRem * (1 - 2 * share)
    return {
      transform: `translateX(${toRem(fromMiddle * GALLERY.slabSpacingRem + drift)}) translateY(${toRem(isHovered ? -GALLERY.hoverLiftRem : 0)}) translateZ(${toRem(isHovered ? GALLERY.hoverDepthRem : 0)}) rotateY(${toDeg(isHovered ? 0 : fromMiddle * -GALLERY.slabTurnDeg)})`,
      opacity: 1,
    }
  }
  if (slotIndex === FIFTH_SLOT_INDEX) {
    return {
      transform: `translateZ(0rem) scale(${String(HIDDEN_SLOT_SCALE)})`,
      opacity: 0,
    }
  }
  const isDisassembling = arrangement === 'disassemble'
  const spreadShare = isDisassembling ? ease(share) : 0
  const spinDeg =
    spreadShare * DISASSEMBLY.faceSpinDeg * (slotIndex % 2 === 1 ? 1 : -1)
  return {
    transform: `rotateY(${toDeg(slotIndex * 90)}) translateZ(${toRem(faceDistanceRem + spreadShare * DISASSEMBLY.faceDistanceRem)}) rotateZ(${toDeg(spinDeg)})`,
    opacity: 1,
  }
}

function toCapFrames({
  arrangement,
  share,
  capDistanceRem,
}: {
  arrangement: BlockArrangement
  share: number
  capDistanceRem: number
}): [PartFrame, PartFrame] {
  const isDisassembling = arrangement === 'disassemble'
  const distanceRem =
    capDistanceRem +
    (isDisassembling ? ease(share) * DISASSEMBLY.capDistanceRem : 0)
  const opacity =
    arrangement === 'gallery' ? 0 : isDisassembling ? 1 - share : 1
  return [
    { transform: `rotateX(90deg) translateZ(${toRem(distanceRem)})`, opacity },
    { transform: `rotateX(-90deg) translateZ(${toRem(distanceRem)})`, opacity },
  ]
}

/**
 * Everything that moves in one frame of the Block's scene (pure): the
 * stage, the Block, each face and cap. The chapter the scroll is in holds a
 * pose; the arrangement says how the parts sit, and the progress through
 * the chapter drives what turns, spreads or drifts (mockup Home, `renderVals`).
 */
export function toSceneFrame({
  progress,
  chapters,
  settings,
  motion,
}: {
  progress: number
  chapters: readonly PosedChapter[]
  settings: Pick<BlockSettings, 'size' | 'tiltDeg' | 'pointerFollow'>
  motion: SceneMotion
}): SceneFrame {
  return toChapterSceneFrame({
    ...toChapterPhase(progress, chapters),
    chapters,
    settings,
    motion,
  })
}

/** The same frame at a place within a chapter: `share` 0 at its start, 1 at its end. */
export function toChapterSceneFrame({
  chapterIndex,
  share,
  chapters,
  settings,
  motion,
}: {
  chapterIndex: number
  share: number
  chapters: readonly Pick<PosedChapter, 'blockPose'>[]
  settings: Pick<BlockSettings, 'size' | 'tiltDeg' | 'pointerFollow'>
  motion: SceneMotion
}): SceneFrame {
  const pose = chapters[chapterIndex]?.blockPose
  if (pose === undefined) {
    throw new Error('A scene needs at least one chapter')
  }
  const { arrangement } = pose
  const { widthRem, heightRem } = BLOCK_SIZES_REM[settings.size]
  const parts = { arrangement, share }
  const scrollYawDeg = toTurnYawDeg(pose, share)
  return {
    chapterIndex,
    arrangement,
    share,
    stageTransform: `translate(${toRem(pose.stageOffset.xRem)}, ${toRem(pose.stageOffset.yRem)})`,
    blockTransform: toBlockTransform({ ...parts, pose }, settings, motion),
    faces: Array.from({ length: FACE_SLOT_COUNT }, (_slot, slotIndex) =>
      toFaceFrame(
        slotIndex,
        { ...parts, faceDistanceRem: widthRem / 2 },
        motion.hoveredSlabIndex,
      ),
    ),
    caps: toCapFrames({ ...parts, capDistanceRem: heightRem / 2 }),
    scrollYawDeg,
    frontFaceIndex: toFrontFaceIndex(scrollYawDeg + motion.turnYawDeg),
  }
}
