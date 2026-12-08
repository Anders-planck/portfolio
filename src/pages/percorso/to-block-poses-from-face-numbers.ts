import {
  BLOCK_FACE_COUNT,
  FACE_ANGLE_DEG,
} from '../../features/block/block-face'
import {
  type BlockPose,
  FRONT_BLOCK_POSE,
  toHeldBlockPose,
} from '../../features/block/block-pose'

/** The close steps back so the skills have room (the mockup's 0.72). */
const CLOSING_SCALE = 0.72

/** The yaw that shows face `faceIndex`, a whole turn away from the one nearest `previousYawDeg`. */
function toYawDegNearest(faceIndex: number, previousYawDeg: number) {
  const fullTurnDeg = FACE_ANGLE_DEG * BLOCK_FACE_COUNT
  const yawDeg = 0 - faceIndex * FACE_ANGLE_DEG
  const turns = Math.round((previousYawDeg - yawDeg) / fullTurnDeg)
  return yawDeg + turns * fullTurnDeg
}

/**
 * The Block's pose in each chapter of Percorso (pure): the opening faces the
 * reader, each step turns to its face by the shorter way from the chapter
 * before, and the close keeps the last face at a smaller size.
 */
export function toBlockPosesFromFaceNumbers(faceNumbers: readonly number[]): {
  opening: BlockPose
  milestones: BlockPose[]
  closing: BlockPose
} {
  const milestones = faceNumbers.reduce<BlockPose[]>((poses, faceNumber) => {
    const previousYawDeg = poses.at(-1)?.yawDeg ?? FRONT_BLOCK_POSE.yawDeg
    return [
      ...poses,
      toHeldBlockPose({
        yawDeg: toYawDegNearest(faceNumber - 1, previousYawDeg),
        scale: FRONT_BLOCK_POSE.scale,
      }),
    ]
  }, [])
  return {
    opening: FRONT_BLOCK_POSE,
    milestones,
    closing: toHeldBlockPose({
      yawDeg: milestones.at(-1)?.yawDeg ?? FRONT_BLOCK_POSE.yawDeg,
      scale: CLOSING_SCALE,
    }),
  }
}
