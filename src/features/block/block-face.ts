import type { ProjectColorToken } from '../../entities/project/project-color'

/** One Face of the Block, as the page gives it. */
export interface BlockFace {
  /** Stable across renders and locales. */
  key: string
  /** A project page's faces set their label a little closer. */
  isLabelTight?: boolean
  /** The ordinal in the corner; the face's own place when not given. */
  number?: string
  label: string
  /** The small line opposite the face number (a year, a code). */
  detail: string
  /** The line shows on the still face (Percorso, a project), not only on a slab. */
  isDetailShown?: boolean
  /** The colour the face wears: its project's (`projects.colorToken`). */
  colorToken: ProjectColorToken
}

/**
 * One slab of the gallery: a project the Block's parts become in Lavori (the
 * fifth is the one only the gallery shows). A link to its project.
 */
export interface BlockSlab {
  key: string
  href: string
  title: string
  line: string
  year: number
  colorToken: ProjectColorToken
}

/** The Block has exactly four faces (GLOSSARY). */
export const BLOCK_FACE_COUNT = 4
/** The faces are a quarter turn apart. */
export const FACE_ANGLE_DEG = 360 / BLOCK_FACE_COUNT

export type BlockFaces = readonly [BlockFace, BlockFace, BlockFace, BlockFace]
