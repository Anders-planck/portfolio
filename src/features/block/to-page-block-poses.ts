import { BLOCK_FACE_COUNT, FACE_ANGLE_DEG } from './block-face'
import { BLOCK_REST_YAW_DEG, type BlockPose } from './block-pose'

/** The mockups' `baseY`: how far the opening unwinds, a chapter drifts, the close turns on. */
const OPENING_YAW_DEG = 40
const CHAPTER_DRIFT_DEG = 12
const CLOSING_TURN_DEG = 70
const CLOSING_SCALE = 0.72
/** Where the stage sits beside the chapter text, and further out at the close. */
const STAGE_OFFSET_REM = 17
const CLOSING_STAGE_OFFSET_REM = 20

/** The yaw that shows face `faceIndex`, a whole turn away from the one nearest `previousYawDeg`. */
function toYawDegNearest(faceIndex: number, previousYawDeg: number) {
  const fullTurnDeg = FACE_ANGLE_DEG * BLOCK_FACE_COUNT
  const yawDeg = 0 - faceIndex * FACE_ANGLE_DEG
  const turns = Math.round((previousYawDeg - yawDeg) / fullTurnDeg)
  return yawDeg + turns * fullTurnDeg
}

/** A pose from the yaws the Block shows at the start and end of its chapter. */
function toPose(
  startYawDeg: number,
  turnDeg: number,
  rest: Pick<BlockPose, 'scale' | 'turnEasing'> & { xRem: number },
): BlockPose {
  return {
    yawDeg: startYawDeg - BLOCK_REST_YAW_DEG,
    turnDeg,
    scale: rest.scale,
    turnEasing: rest.turnEasing,
    stageOffset: { xRem: rest.xRem, yRem: 0 },
    arrangement: 'block',
  }
}

/**
 * The Block's pose in each chapter of Percorso and of a project page (pure,
 * mockups ProgettoView and Percorso): the opening unwinds to the first face,
 * each chapter turns to its face by the shorter way and drifts past it, and
 * the close turns on at a smaller size.
 */
export function toPageBlockPoses(
  faceIndices: readonly number[],
  /** Where the last chapter ends: smaller and further out unless given. */
  closingRest = { scale: CLOSING_SCALE, xRem: CLOSING_STAGE_OFFSET_REM },
): {
  opening: BlockPose
  chapters: BlockPose[]
  closing: BlockPose
} {
  const faceYaws = faceIndices.reduce<number[]>(
    (yaws, faceIndex) => [
      ...yaws,
      toYawDegNearest(faceIndex, yaws.at(-1) ?? 0),
    ],
    [],
  )
  const held = { scale: 1, xRem: STAGE_OFFSET_REM }
  return {
    opening: toPose(OPENING_YAW_DEG, -OPENING_YAW_DEG, {
      ...held,
      turnEasing: 'out',
    }),
    chapters: faceYaws.map((yawDeg) =>
      toPose(yawDeg + CHAPTER_DRIFT_DEG / 2, -CHAPTER_DRIFT_DEG, {
        ...held,
        turnEasing: 'linear',
      }),
    ),
    closing: toPose(faceYaws.at(-1) ?? 0, -CLOSING_TURN_DEG, {
      ...closingRest,
      turnEasing: 'out',
    }),
  }
}
