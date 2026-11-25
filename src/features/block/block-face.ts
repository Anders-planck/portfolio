import type { ProjectColorToken } from '../../entities/project/project-color'

/** The theme colour pair a face wears: its project's colour. */
export type BlockFaceTone = ProjectColorToken

/** One Face of the Block, as the page gives it. */
export interface BlockFace {
  /** Stable across renders and locales. */
  key: string
  label: string
  /** The small line opposite the face number (a year, a code). */
  detail: string
  tone: BlockFaceTone
}

/** The Block has exactly four faces (GLOSSARY). */
export const BLOCK_FACE_COUNT = 4
/** The faces are a quarter turn apart. */
export const FACE_ANGLE_DEG = 360 / BLOCK_FACE_COUNT

export type BlockFaces = readonly [BlockFace, BlockFace, BlockFace, BlockFace]
