import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Section } from '@astryxdesign/core/Section'
import { HStack, VStack } from '@astryxdesign/core/Stack'

import {
  type ChapterMotion,
  DEFAULT_CHAPTER_LOOK,
} from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { StepControl } from './scene-step-control'

const SCENE_COPY = CMS_HOME_MESSAGES.scene

interface Range {
  min: number
  max: number
  step: number
}

export interface MotionLimits {
  turnDeg: Range
  scale: Range
  stageOffsetRem: Range
  arrangements: readonly NonNullable<ChapterMotion['arrangement']>[]
  turnEasings: readonly NonNullable<ChapterMotion['turnEasing']>[]
}

/** One chapter's motion: its turn, size, stage place, arrangement and pacing. */
function ChapterMotionRow({
  motion,
  name,
  limits,
  onChange,
}: {
  motion: ChapterMotion
  name: string
  limits: MotionLimits
  onChange: (edit: Partial<ChapterMotion>) => void
}) {
  const stageOffset = motion.stageOffset ?? DEFAULT_CHAPTER_LOOK.stageOffset
  return (
    <VStack gap={4}>
      <HStack gap={4} align="end">
        <NumberInput
          label={SCENE_COPY.motionTurn(name)}
          value={motion.turnDeg}
          min={limits.turnDeg.min}
          max={limits.turnDeg.max}
          step={limits.turnDeg.step}
          onChange={(turnDeg) => {
            onChange({ turnDeg })
          }}
        />
        <NumberInput
          label={SCENE_COPY.motionScale(name)}
          value={motion.scale}
          min={limits.scale.min}
          max={limits.scale.max}
          step={limits.scale.step}
          onChange={(scale) => {
            onChange({ scale })
          }}
        />
        <NumberInput
          label={SCENE_COPY.motionStageX(name)}
          value={stageOffset.xRem}
          min={limits.stageOffsetRem.min}
          max={limits.stageOffsetRem.max}
          step={limits.stageOffsetRem.step}
          onChange={(xRem) => {
            onChange({ stageOffset: { ...stageOffset, xRem } })
          }}
        />
        <NumberInput
          label={SCENE_COPY.motionStageY(name)}
          value={stageOffset.yRem}
          min={limits.stageOffsetRem.min}
          max={limits.stageOffsetRem.max}
          step={limits.stageOffsetRem.step}
          onChange={(yRem) => {
            onChange({ stageOffset: { ...stageOffset, yRem } })
          }}
        />
      </HStack>
      <HStack gap={4} align="end">
        <StepControl
          label={SCENE_COPY.motionArrangement(name)}
          steps={limits.arrangements}
          value={motion.arrangement ?? DEFAULT_CHAPTER_LOOK.arrangement}
          toStepLabel={(arrangement) => SCENE_COPY.arrangements[arrangement]}
          onChange={(arrangement) => {
            onChange({ arrangement })
          }}
        />
        <StepControl
          label={SCENE_COPY.motionEasing(name)}
          steps={limits.turnEasings}
          value={motion.turnEasing ?? DEFAULT_CHAPTER_LOOK.turnEasing}
          toStepLabel={(turnEasing) => SCENE_COPY.easings[turnEasing]}
          onChange={(turnEasing) => {
            onChange({ turnEasing })
          }}
        />
      </HStack>
    </VStack>
  )
}

/**
 * How the Block moves in each chapter of the page: how far it turns while
 * the chapter scrolls by and how that is paced, its size, where its stage
 * sits and how its parts are arranged (block, taken apart, gallery). One
 * row per chapter, named as in Pagine e capitoli; `motions` are in chapter
 * order.
 */
export function SceneMotionEditor({
  motions,
  chapterNames,
  limits,
  onMotionChange,
}: {
  motions: readonly ChapterMotion[]
  limits: MotionLimits
  chapterNames: Readonly<Record<string, string>>
  onMotionChange: (chapterKey: string, edit: Partial<ChapterMotion>) => void
}) {
  return (
    <Section>
      <FormLayout>
        <Heading level={2}>{SCENE_COPY.motionSection}</Heading>
        {motions.map((motion) => (
          <ChapterMotionRow
            key={motion.chapterKey}
            motion={motion}
            name={chapterNames[motion.chapterKey] ?? motion.chapterKey}
            limits={limits}
            onChange={(edit) => {
              onMotionChange(motion.chapterKey, edit)
            }}
          />
        ))}
      </FormLayout>
    </Section>
  )
}
