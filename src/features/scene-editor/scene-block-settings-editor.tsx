import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Section } from '@astryxdesign/core/Section'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'

import type { SceneFields } from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'

const SCENE_COPY = CMS_HOME_MESSAGES.scene

/** The Block settings this editor changes. */
type BlockSettingsFields = Pick<
  SceneFields,
  'size' | 'perspective' | 'tiltDeg' | 'drag' | 'pointerFollow'
>

function pickStep<Step extends string | number>(
  steps: readonly Step[],
  value: string,
): Step | undefined {
  return steps.find((step) => String(step) === value)
}

function StepControl<Step extends string | number>({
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
    <VStack gap={2}>
      <Text type="label">{label}</Text>
      <SegmentedControl
        label={label}
        value={String(value)}
        onChange={(selected) => {
          const step = pickStep(steps, selected)
          if (step !== undefined) {
            onChange(step)
          }
        }}
      >
        {steps.map((step) => (
          <SegmentedControlItem
            key={step}
            value={String(step)}
            label={toStepLabel(step)}
          />
        ))}
      </SegmentedControl>
    </VStack>
  )
}

type InteractionLimits = Record<
  'pitchLimitDeg' | 'yawDeg' | 'pitchDeg' | 'afterTurnDeg',
  { min: number; max: number }
>

/** Drag and pointer follow: whether each is on and how far it moves the Block. */
function InteractionFields({
  settings,
  limits,
  onChange,
}: {
  settings: Pick<BlockSettingsFields, 'drag' | 'pointerFollow'>
  limits: InteractionLimits
  onChange: (edit: Partial<BlockSettingsFields>) => void
}) {
  const { drag, pointerFollow } = settings
  const editPointer = (edit: Partial<SceneFields['pointerFollow']>) => {
    onChange({ pointerFollow: { ...pointerFollow, ...edit } })
  }
  return (
    <>
      <Heading level={2}>{SCENE_COPY.interactionSection}</Heading>
      <Switch
        label={SCENE_COPY.dragEnabled}
        value={drag.isEnabled}
        onChange={(isEnabled) => {
          onChange({ drag: { ...drag, isEnabled } })
        }}
      />
      <NumberInput
        label={SCENE_COPY.dragPitchLimit}
        value={drag.pitchLimitDeg}
        min={limits.pitchLimitDeg.min}
        max={limits.pitchLimitDeg.max}
        onChange={(pitchLimitDeg) => {
          onChange({ drag: { ...drag, pitchLimitDeg } })
        }}
      />
      <Switch
        label={SCENE_COPY.pointerEnabled}
        value={pointerFollow.isEnabled}
        onChange={(isEnabled) => {
          editPointer({ isEnabled })
        }}
      />
      <NumberInput
        label={SCENE_COPY.pointerYaw}
        value={pointerFollow.yawDeg}
        min={limits.yawDeg.min}
        max={limits.yawDeg.max}
        onChange={(yawDeg) => {
          editPointer({ yawDeg })
        }}
      />
      <NumberInput
        label={SCENE_COPY.pointerPitch}
        value={pointerFollow.pitchDeg}
        min={limits.pitchDeg.min}
        max={limits.pitchDeg.max}
        onChange={(pitchDeg) => {
          editPointer({ pitchDeg })
        }}
      />
      <NumberInput
        label={SCENE_COPY.pointerAfterTurn}
        value={pointerFollow.afterTurnDeg}
        min={limits.afterTurnDeg.min}
        max={limits.afterTurnDeg.max}
        onChange={(afterTurnDeg) => {
          editPointer({ afterTurnDeg })
        }}
      />
    </>
  )
}

/**
 * The Block's measures and how the reader moves it: size, perspective and
 * rest tilt as steps of the theme (resolution 22), drag with its tip limit,
 * and how far it follows the mouse (never on touch or with reduced motion).
 */
export function SceneBlockSettingsEditor({
  settings,
  limits,
  onChange,
}: {
  settings: BlockSettingsFields
  limits: InteractionLimits & {
    sizes: readonly SceneFields['size'][]
    perspectives: readonly SceneFields['perspective'][]
    tiltsDeg: readonly SceneFields['tiltDeg'][]
  }
  onChange: (edit: Partial<BlockSettingsFields>) => void
}) {
  return (
    <Section>
      <FormLayout>
        <Heading level={2}>{SCENE_COPY.measuresSection}</Heading>
        <StepControl
          label={SCENE_COPY.size}
          steps={limits.sizes}
          value={settings.size}
          toStepLabel={(size) => SCENE_COPY.sizes[size]}
          onChange={(size) => {
            onChange({ size })
          }}
        />
        <StepControl
          label={SCENE_COPY.perspective}
          steps={limits.perspectives}
          value={settings.perspective}
          toStepLabel={(perspective) => SCENE_COPY.perspectives[perspective]}
          onChange={(perspective) => {
            onChange({ perspective })
          }}
        />
        <StepControl
          label={SCENE_COPY.tilt}
          steps={limits.tiltsDeg}
          value={settings.tiltDeg}
          toStepLabel={(tiltDeg) => SCENE_COPY.tiltStep(String(tiltDeg))}
          onChange={(tiltDeg) => {
            onChange({ tiltDeg })
          }}
        />
        <InteractionFields
          settings={settings}
          limits={limits}
          onChange={onChange}
        />
      </FormLayout>
    </Section>
  )
}
