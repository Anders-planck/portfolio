import { VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'

import type { SceneFields } from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { RangeField } from '../../shared/ui/cms/range-field'

const COPY = CMS_HOME_MESSAGES.scene

export interface InteractionLimits {
  pitchLimitDeg: { min: number; max: number }
  yawDeg: { min: number; max: number }
  pitchDeg: { min: number; max: number }
  afterTurnDeg: { min: number; max: number }
}

const toDegrees = (value: number) => `${String(value)}°`

/**
 * How the reader moves the Block: drag with its tip limit, and how far it
 * follows the mouse (never on touch or with reduced motion).
 */
export function InteractionPanel({
  settings,
  limits,
  onChange,
}: {
  settings: Pick<SceneFields, 'drag' | 'pointerFollow'>
  limits: InteractionLimits
  onChange: (edit: Partial<SceneFields>) => void
}) {
  const { drag, pointerFollow } = settings
  const editPointer = (edit: Partial<SceneFields['pointerFollow']>) => {
    onChange({ pointerFollow: { ...pointerFollow, ...edit } })
  }
  const pointerRanges = [
    ['yawDeg', COPY.pointerYaw],
    ['pitchDeg', COPY.pointerPitch],
    ['afterTurnDeg', COPY.pointerAfterTurn],
  ] as const
  return (
    <VStack gap={4} className="gap-4.5">
      <Switch
        label={COPY.dragEnabled}
        description={COPY.dragHint}
        labelPosition="start"
        labelSpacing="spread"
        value={drag.isEnabled}
        onChange={(isEnabled) => {
          onChange({ drag: { ...drag, isEnabled } })
        }}
      />
      <RangeField
        label={COPY.dragPitchLimit}
        value={drag.pitchLimitDeg}
        {...limits.pitchLimitDeg}
        step={1}
        format={toDegrees}
        onChange={(pitchLimitDeg) => {
          onChange({ drag: { ...drag, pitchLimitDeg } })
        }}
      />
      <Switch
        label={COPY.pointerEnabled}
        description={COPY.pointerHint}
        labelPosition="start"
        labelSpacing="spread"
        value={pointerFollow.isEnabled}
        onChange={(isEnabled) => {
          editPointer({ isEnabled })
        }}
      />
      {pointerRanges.map(([field, label]) => (
        <RangeField
          key={field}
          label={label}
          value={pointerFollow[field]}
          {...limits[field]}
          step={1}
          format={toDegrees}
          onChange={(value) => {
            editPointer({ [field]: value })
          }}
        />
      ))}
    </VStack>
  )
}
