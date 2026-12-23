import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'

import type { SceneFields } from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { StepControl } from './scene-step-control'

const COPY = CMS_HOME_MESSAGES.scene

export interface MeasureLimits {
  sizes: readonly SceneFields['size'][]
  perspectives: readonly SceneFields['perspective'][]
  tiltsDeg: readonly SceneFields['tiltDeg'][]
}

/** The Block's measures, as steps of the theme (resolution 22). */
export function MeasuresPanel({
  settings,
  limits,
  onChange,
}: {
  settings: Pick<SceneFields, 'size' | 'perspective' | 'tiltDeg'>
  limits: MeasureLimits
  onChange: (edit: Partial<SceneFields>) => void
}) {
  return (
    <VStack gap={4} className="gap-4.5">
      <StepControl
        label={COPY.size}
        steps={limits.sizes}
        value={settings.size}
        toStepLabel={(size) => COPY.sizes[size]}
        onChange={(size) => {
          onChange({ size })
        }}
      />
      <StepControl
        label={COPY.perspective}
        steps={limits.perspectives}
        value={settings.perspective}
        toStepLabel={(perspective) => COPY.perspectives[perspective]}
        onChange={(perspective) => {
          onChange({ perspective })
        }}
      />
      <Selector
        label={COPY.tilt}
        value={String(settings.tiltDeg)}
        options={limits.tiltsDeg.map((tilt) => ({
          value: String(tilt),
          label: `${String(-tilt).replace('-', '−')}°`,
        }))}
        onChange={(selected) => {
          const tiltDeg = limits.tiltsDeg.find(
            (tilt) => String(tilt) === selected,
          )
          if (tiltDeg !== undefined) {
            onChange({ tiltDeg })
          }
        }}
      />
    </VStack>
  )
}
