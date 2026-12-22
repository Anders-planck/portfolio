import type { ReadyHome } from '../../entities/home/home-query-options'

/**
 * How a Block looks and moves, as a scene publishes it (cms-scena): the
 * shape `home.getPublished` sends. Sizes and perspectives are steps of the
 * theme's scales, not free lengths.
 */
type SceneBlockSettings = ReadyHome['block']

/**
 * A scene's settings, or the smaller Block of the pages without a scene
 * (`compact`, leaning back 12 degrees: mockups ProgettoView and Percorso).
 */
export type BlockSettings = Omit<SceneBlockSettings, 'size' | 'tiltDeg'> & {
  size: SceneBlockSettings['size'] | 'compact' | 'project'
  tiltDeg: SceneBlockSettings['tiltDeg'] | 12
  /** A project page: entering another chapter undoes the visitor's turn. */
  isTurnResetOnChapter?: boolean
}

/** The mockup's Block (Home, cms-scena), for pages without a scene. */
export const DEFAULT_BLOCK_SETTINGS: BlockSettings = {
  size: 'medium',
  perspective: 'distant',
  tiltDeg: 14,
  drag: { isEnabled: true, pitchLimitDeg: 20 },
  pointerFollow: { isEnabled: true, yawDeg: 30, pitchDeg: 10, afterTurnDeg: 6 },
}

/** The Block of Percorso and of a project page (their mockups). */
export const PAGE_BLOCK_SETTINGS: BlockSettings = {
  ...DEFAULT_BLOCK_SETTINGS,
  size: 'compact',
  tiltDeg: 12,
  pointerFollow: { isEnabled: true, yawDeg: 24, pitchDeg: 8, afterTurnDeg: 6 },
}

/**
 * The perspective class of the element that holds the Block and what stands
 * with it (Tailwind's steps, which the theme's `--perspective-*` set): the
 * vanishing point is the middle of that element.
 */
/** The Block of a project page (mockup ProgettoView). */
export const PROJECT_BLOCK_SETTINGS: BlockSettings = {
  ...PAGE_BLOCK_SETTINGS,
  size: 'project',
  isTurnResetOnChapter: true,
}

export const PERSPECTIVE_CLASSES: Record<BlockSettings['perspective'], string> =
  {
    normal: 'perspective-normal',
    midrange: 'perspective-midrange',
    distant: 'perspective-distant',
  }
