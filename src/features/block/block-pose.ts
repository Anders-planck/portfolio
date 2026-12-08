import type { ReadyHome } from '../../entities/home/home-query-options'

/**
 * How a chapter holds the Block, as the scene publishes it (cms-scena): where
 * its turn starts, how far it turns while the chapter scrolls, its size, where
 * the stage sits and how its parts are arranged.
 */
export type BlockPose = ReadyHome['chapters'][number]['blockPose']

export type BlockArrangement = BlockPose['arrangement']

/** The Block's rest turn: a little away from square, so its side shows. */
export const BLOCK_REST_YAW_DEG = 20

/** Facing the reader at full size, in the middle of the stage. */
export const FRONT_BLOCK_POSE: BlockPose = {
  yawDeg: 0,
  turnDeg: 0,
  scale: 1,
  stageOffset: { xRem: 0, yRem: 0 },
  arrangement: 'block',
  turnEasing: 'linear',
}

/**
 * Where the stage sits on a page that sets no offset of its own: on the
 * right, clear of the chapter text (mockup Home, hero).
 */
export const HELD_STAGE_OFFSET_REM = 16

/**
 * A pose a chapter holds while it is read, without turning during it: how
 * pages that give each chapter one turn and one size (Percorso, a project)
 * say it. The Block sits on the right, beside the chapter text.
 */
export function toHeldBlockPose({
  yawDeg,
  scale,
}: Pick<BlockPose, 'yawDeg' | 'scale'>): BlockPose {
  return {
    ...FRONT_BLOCK_POSE,
    yawDeg,
    scale,
    stageOffset: { xRem: HELD_STAGE_OFFSET_REM, yRem: 0 },
  }
}
