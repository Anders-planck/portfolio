import { type Infer, v } from 'convex/values'

import {
  CHAPTER_LABEL_MAX_LENGTH,
  chapterSourceValidator,
  SCROLL_SHARE_LIMITS,
} from '../content/page'
import {
  blockArrangementValidator,
  blockPerspectiveValidator,
  blockSizeValidator,
  blockTiltDegValidator,
  SCENE_LIMITS,
  turnEasingValidator,
} from '../content/scene'
import { HOME_SLAB_COUNT } from './sections'

/**
 * What the CMS editors of Home let the owner pick: the ranges saving checks
 * (`page.ts`, `scene.ts`), the steps the validators allow and how many slabs
 * the gallery shows, so the inputs and the server share one rule.
 */

const rangeValidator = v.object({ min: v.number(), max: v.number() })
const steppedRangeValidator = v.object({
  min: v.number(),
  max: v.number(),
  step: v.number(),
})

export const editorLimitsValidator = v.object({
  scrollShare: rangeValidator,
  chapterSources: v.array(chapterSourceValidator),
  chapterLabelMaxLength: v.number(),
  scene: v.object({
    sizes: v.array(blockSizeValidator),
    perspectives: v.array(blockPerspectiveValidator),
    tiltsDeg: v.array(blockTiltDegValidator),
    arrangements: v.array(blockArrangementValidator),
    turnEasings: v.array(turnEasingValidator),
    year: rangeValidator,
    faceLabelMaxLength: v.number(),
    turnDeg: steppedRangeValidator,
    scale: steppedRangeValidator,
    stageOffsetRem: steppedRangeValidator,
    pitchLimitDeg: rangeValidator,
    yawDeg: rangeValidator,
    pitchDeg: rangeValidator,
    afterTurnDeg: rangeValidator,
  }),
  slabCount: v.number(),
})

/** The values a union validator allows, in its order: a control's steps. */
function toSteps<Value extends string | number>(validator: {
  members: readonly { value: Value }[]
}): Value[] {
  return validator.members.map((member) => member.value)
}

export const HOME_EDITOR_LIMITS: Infer<typeof editorLimitsValidator> = {
  scrollShare: SCROLL_SHARE_LIMITS,
  chapterSources: toSteps(chapterSourceValidator),
  chapterLabelMaxLength: CHAPTER_LABEL_MAX_LENGTH,
  scene: {
    ...SCENE_LIMITS,
    sizes: toSteps(blockSizeValidator),
    perspectives: toSteps(blockPerspectiveValidator),
    tiltsDeg: toSteps(blockTiltDegValidator),
    arrangements: toSteps(blockArrangementValidator),
    turnEasings: toSteps(turnEasingValidator),
  },
  slabCount: HOME_SLAB_COUNT,
}
