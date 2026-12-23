import { Grid } from '@astryxdesign/core/Grid'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import {
  type ChapterMotion,
  DEFAULT_CHAPTER_LOOK,
} from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { RangeField } from '../../shared/ui/cms/range-field'
import {
  FACE_NUMBER_PX,
  type PreviewFace,
  toFaceToneClasses,
} from './face-tone'

const COPY = CMS_HOME_MESSAGES.scene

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

/** A Selector over a list of steps. */
function StepSelector<Step extends string>({
  label,
  steps,
  value,
  toStepLabel,
  onChange,
}: {
  label: string
  steps: readonly Step[]
  value: Step
  toStepLabel: (step: Step) => string
  onChange: (step: Step) => void
}) {
  return (
    <Selector
      label={label}
      value={value}
      options={steps.map((step) => ({
        value: step,
        label: toStepLabel(step),
      }))}
      onChange={(selected) => {
        const step = steps.find((candidate) => candidate === selected)
        if (step !== undefined) {
          onChange(step)
        }
      }}
    />
  )
}

const toTurn = (value: number) => `${value > 0 ? '+' : ''}${String(value)}°`
const toRem = (value: number) => `${value.toLocaleString('it-IT')} rem`

/** Where the Block's stage sits, from its usual place. */
function StageRanges({
  stageOffset,
  limits,
  onChange,
}: {
  stageOffset: NonNullable<ChapterMotion['stageOffset']>
  limits: Range
  onChange: (stageOffset: NonNullable<ChapterMotion['stageOffset']>) => void
}) {
  return (
    <Grid columns={2} gap={3}>
      <RangeField
        label={COPY.motionStageX}
        value={stageOffset.xRem}
        {...limits}
        format={toRem}
        onChange={(xRem) => {
          onChange({ ...stageOffset, xRem })
        }}
      />
      <RangeField
        label={COPY.motionStageY}
        value={stageOffset.yRem}
        {...limits}
        format={toRem}
        onChange={(yRem) => {
          onChange({ ...stageOffset, yRem })
        }}
      />
    </Grid>
  )
}

/** The four faces as the chapter leaves them, side by side. */
function MidChapter({
  name,
  faces,
}: {
  name: string
  faces: readonly PreviewFace[]
}) {
  return (
    <CmsBox>
      <Text type="body" size="xsm" color="secondary">
        {COPY.midChapter(name)}
      </Text>
      {/* Two by two where four would leave no room for a word. */}
      <VStack className="@container w-full">
        <Grid
          columns={2}
          gap={2}
          className="mt-0.5 w-full @[18rem]:grid-cols-4"
        >
          {faces.map((face) => (
            <VStack
              key={face.key}
              justify="between"
              className={`h-30 min-w-0 rounded-(--radius-inner) border border-(--color-text-primary)/12 p-2 ${toFaceToneClasses(face.project)}`}
            >
              <Text
                type="body"
                weight="semibold"
                color="inherit"
                style={{ fontSize: FACE_NUMBER_PX }}
              >
                {face.number}
              </Text>
              <Text
                type="body"
                weight="semibold"
                color="inherit"
                style={{ fontSize: FACE_NUMBER_PX }}
                maxLines={1}
              >
                {/* The first word, as the boards cut it; the rows say all. */}
                {face.label.split(' ')[0]}
              </Text>
            </VStack>
          ))}
        </Grid>
      </VStack>
    </CmsBox>
  )
}

/**
 * How the Block moves in one chapter of the page: how far it turns while the
 * chapter scrolls by and how that is paced, its size, where its stage sits and
 * how its parts are arranged.
 */
export function MotionPanel({
  motion,
  chapters,
  faces,
  limits,
  onChapterOpen,
  onChange,
}: {
  motion: ChapterMotion
  chapters: readonly { key: string; name: string }[]
  faces: readonly PreviewFace[]
  limits: MotionLimits
  onChapterOpen: (chapterKey: string) => void
  onChange: (edit: Partial<ChapterMotion>) => void
}) {
  const stageOffset = motion.stageOffset ?? DEFAULT_CHAPTER_LOOK.stageOffset
  const name = chapters.find(({ key }) => key === motion.chapterKey)?.name ?? ''
  return (
    <VStack gap={4} className="gap-4.5">
      <SegmentedControl
        label={COPY.previewChapter}
        value={motion.chapterKey}
        size="sm"
        className="h-auto w-full flex-wrap *:flex-auto max-sm:*:px-1"
        onChange={onChapterOpen}
      >
        {chapters.map((chapter) => (
          <SegmentedControlItem
            key={chapter.key}
            value={chapter.key}
            label={chapter.name}
          />
        ))}
      </SegmentedControl>
      <StepSelector
        label={COPY.motionArrangement}
        steps={limits.arrangements}
        value={motion.arrangement ?? DEFAULT_CHAPTER_LOOK.arrangement}
        toStepLabel={(arrangement) => COPY.arrangements[arrangement]}
        onChange={(arrangement) => {
          onChange({ arrangement })
        }}
      />
      <RangeField
        label={COPY.motionTurn}
        description={COPY.motionTurnRange(
          String(limits.turnDeg.min).replace('-', '−'),
          String(limits.turnDeg.max),
        )}
        value={motion.turnDeg}
        {...limits.turnDeg}
        format={toTurn}
        onChange={(turnDeg) => {
          onChange({ turnDeg })
        }}
      />
      <RangeField
        label={COPY.motionScale}
        value={motion.scale}
        {...limits.scale}
        format={(value) => value.toLocaleString('it-IT')}
        onChange={(scale) => {
          onChange({ scale })
        }}
      />
      <StageRanges
        stageOffset={stageOffset}
        limits={limits.stageOffsetRem}
        onChange={(next) => {
          onChange({ stageOffset: next })
        }}
      />
      <StepSelector
        label={COPY.motionEasing}
        steps={limits.turnEasings}
        value={motion.turnEasing ?? DEFAULT_CHAPTER_LOOK.turnEasing}
        toStepLabel={(turnEasing) => COPY.easings[turnEasing]}
        onChange={(turnEasing) => {
          onChange({ turnEasing })
        }}
      />
      <MidChapter name={name} faces={faces} />
    </VStack>
  )
}
