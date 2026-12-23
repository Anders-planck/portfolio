import { Grid } from '@astryxdesign/core/Grid'

import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { Knob } from './knob'
import type { MotionSectionProps } from './motion-section'

const COPY = CMS_MOTION_MESSAGES

/** What follows the mouse: the magnetic buttons and the tilting slabs. */
export function MagnetPanel({ motion, limits, edit }: MotionSectionProps) {
  const { magnetic, cardTilt } = motion
  return (
    <>
      <Knob
        label={COPY.magneticRadius}
        value={magnetic.radiusPx}
        range={limits.magneticRadiusPx}
        step={1}
        format={COPY.pxValue}
        onChange={(radiusPx) => {
          edit({ magnetic: { ...magnetic, radiusPx } })
        }}
      />
      <Knob
        label={COPY.magneticStrength}
        value={magnetic.strength}
        range={limits.magneticStrength}
        step={0.01}
        format={COPY.strengthValue}
        onChange={(strength) => {
          edit({ magnetic: { ...magnetic, strength } })
        }}
      />
      <Knob
        label={COPY.magneticTextStrength}
        value={magnetic.textStrength}
        range={limits.magneticTextStrength}
        step={0.01}
        format={COPY.strengthValue}
        onChange={(textStrength) => {
          edit({ magnetic: { ...magnetic, textStrength } })
        }}
      />
      <Grid columns={2} gap={3}>
        <Knob
          label={COPY.tiltPitch}
          value={cardTilt.pitchDeg}
          range={limits.cardTiltPitchDeg}
          step={1}
          format={COPY.degValue}
          onChange={(pitchDeg) => {
            edit({ cardTilt: { ...cardTilt, pitchDeg } })
          }}
        />
        <Knob
          label={COPY.tiltYaw}
          value={cardTilt.yawDeg}
          range={limits.cardTiltYawDeg}
          step={1}
          format={COPY.degValue}
          onChange={(yawDeg) => {
            edit({ cardTilt: { ...cardTilt, yawDeg } })
          }}
        />
      </Grid>
    </>
  )
}
