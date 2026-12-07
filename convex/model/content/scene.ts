import { type Infer, v } from 'convex/values'

/**
 * Scene collection: the Block of an immersive page (cms-scena). One document
 * per page (key `home`): its four faces, its size, perspective and tilt, how
 * it moves in each chapter, and how drag and the pointer move it. A face
 * names a project and wears that project's colour, which lives only on the
 * project (PLAN, data model). Sizes and perspectives are theme steps, not
 * free lengths (resolution 22).
 */

/** The Block has exactly four faces (GLOSSARY). */
export const SCENE_FACE_COUNT = 4

export const blockSizeValidator = v.union(
  v.literal('small'),
  v.literal('medium'),
  v.literal('large'),
)
export type BlockSize = Infer<typeof blockSizeValidator>

/** Steps of the theme's perspective scale, nearest first. */
export const blockPerspectiveValidator = v.union(
  v.literal('normal'),
  v.literal('midrange'),
  v.literal('distant'),
)
export type BlockPerspective = Infer<typeof blockPerspectiveValidator>

/** How far the Block leans back at rest, in degrees (a step each). */
export const blockTiltDegValidator = v.union(
  v.literal(0),
  v.literal(7),
  v.literal(14),
  v.literal(21),
  v.literal(28),
)
export type BlockTiltDeg = Infer<typeof blockTiltDegValidator>

export const sceneFaceFieldsValidator = v.object({
  /** Stable across saves and locales. */
  key: v.string(),
  /** The year on the face: a dedicated date field, not prose (ADR 0004). */
  year: v.number(),
  /** The project the face stands for; null until the owner picks one. */
  projectKey: v.union(v.string(), v.null()),
})
export type SceneFaceFields = Infer<typeof sceneFaceFieldsValidator>

/** How the Block moves while a chapter scrolls by. */
export const chapterMotionValidator = v.object({
  chapterKey: v.string(),
  /** How far the Block turns during the chapter (mockup "Rotazione"). */
  turnDeg: v.number(),
  scale: v.number(),
})
export type ChapterMotion = Infer<typeof chapterMotionValidator>

export const sceneFieldsValidator = v.object({
  faces: v.array(sceneFaceFieldsValidator),
  size: blockSizeValidator,
  perspective: blockPerspectiveValidator,
  tiltDeg: blockTiltDegValidator,
  chapterMotion: v.array(chapterMotionValidator),
  drag: v.object({
    isEnabled: v.boolean(),
    /** The most a drag tips the Block up or down. */
    pitchLimitDeg: v.number(),
  }),
  pointerFollow: v.object({
    isEnabled: v.boolean(),
    /** How far the Block leans toward a pointer at the viewport's edge. */
    yawDeg: v.number(),
    pitchDeg: v.number(),
    /** The most it leans once the reader has turned it. */
    afterTurnDeg: v.number(),
  }),
})
export type SceneFields = Infer<typeof sceneFieldsValidator>

export const sceneContentFieldsValidator = v.object({
  faces: v.array(v.object({ faceKey: v.string(), label: v.string() })),
})
export type SceneContentFields = Infer<typeof sceneContentFieldsValidator>

/**
 * Limits of the numeric scene settings, checked on save; the CMS reads them
 * (`home.getEditorLimits`) for its inputs, so both sides use one rule.
 */
export const SCENE_LIMITS = {
  /** A face's year: the years ADR 0004 lets dates use. */
  year: { min: 1990, max: 2099 },
  turnDeg: { min: -360, max: 360, step: 5 },
  scale: { min: 0.3, max: 1.5, step: 0.01 },
  pitchLimitDeg: { min: 0, max: 40 },
  yawDeg: { min: 0, max: 45 },
  pitchDeg: { min: 0, max: 20 },
  afterTurnDeg: { min: 0, max: 20 },
} as const

function isWithin(value: number, { min, max }: { min: number; max: number }) {
  return value >= min && value <= max
}

/** Whether every scene setting an edit names is in range (pure). */
export function areSceneFieldsInLimits(fields: Partial<SceneFields>): boolean {
  const { faces, chapterMotion, drag, pointerFollow } = fields
  return [
    faces === undefined ||
      (faces.length === SCENE_FACE_COUNT &&
        faces.every((face) => isWithin(face.year, SCENE_LIMITS.year))),
    (chapterMotion ?? []).every(
      ({ turnDeg, scale }) =>
        isWithin(turnDeg, SCENE_LIMITS.turnDeg) &&
        isWithin(scale, SCENE_LIMITS.scale),
    ),
    drag === undefined ||
      isWithin(drag.pitchLimitDeg, SCENE_LIMITS.pitchLimitDeg),
    pointerFollow === undefined ||
      (isWithin(pointerFollow.yawDeg, SCENE_LIMITS.yawDeg) &&
        isWithin(pointerFollow.pitchDeg, SCENE_LIMITS.pitchDeg) &&
        isWithin(pointerFollow.afterTurnDeg, SCENE_LIMITS.afterTurnDeg)),
  ].every(Boolean)
}

/** Values a scene starts from before its first edit (mockup cms-scena). */
export const EMPTY_SCENE_FIELDS: SceneFields = {
  faces: [],
  size: 'medium',
  perspective: 'distant',
  tiltDeg: 14,
  chapterMotion: [],
  drag: { isEnabled: true, pitchLimitDeg: 20 },
  pointerFollow: { isEnabled: true, yawDeg: 30, pitchDeg: 10, afterTurnDeg: 6 },
}

export const EMPTY_SCENE_CONTENT_FIELDS: SceneContentFields = { faces: [] }

/** The per-locale content of a record that carries more (a snapshot entry). */
export function pickSceneContentFields(
  record: SceneContentFields,
): SceneContentFields {
  return { faces: record.faces }
}
