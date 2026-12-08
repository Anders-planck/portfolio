import { Grid } from '@astryxdesign/core/Grid'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Slider } from '@astryxdesign/core/Slider'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import type {
  AppearanceLimits,
  MotionFields,
} from '../../entities/appearance/appearance-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CmsSplit } from '../../shared/cms-page/cms-split'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { MotionTokensTable } from './motion-tokens-table'

const COPY = CMS_MOTION_MESSAGES
const CHARACTERS = ['crisp', 'standard', 'expressive'] as const

function isCharacter(value: string): value is MotionFields['character'] {
  return CHARACTERS.some((character) => character === value)
}

interface Range {
  min: number
  max: number
}

function Knob({
  label,
  description,
  value,
  range,
  step,
  format,
  onChange,
}: {
  label: string
  description?: string
  value: number
  range: Range
  step: number
  format: (value: number) => string
  onChange: (value: number) => void
}) {
  return (
    <Slider
      label={label}
      {...(description === undefined ? {} : { description })}
      value={value}
      min={range.min}
      max={range.max}
      step={step}
      valueDisplay="text"
      formatValue={format}
      onChange={(next: number) => {
        onChange(next)
      }}
    />
  )
}

interface SectionProps {
  motion: MotionFields
  limits: AppearanceLimits
  edit: (change: Partial<MotionFields>) => void
}

function ThemeKnobsCard({ motion, limits, edit }: SectionProps) {
  return (
    <CmsCard title={COPY.themeSection}>
      <Grid columns={2} gap={4}>
        <Knob
          label={COPY.tempo}
          description={COPY.tempoHint}
          value={motion.tempo}
          range={limits.tempo}
          step={0.05}
          format={COPY.tempoValue}
          onChange={(tempo) => {
            edit({ tempo })
          }}
        />
        <SegmentedControl
          label={COPY.character}
          value={motion.character}
          onChange={(value) => {
            if (isCharacter(value)) {
              edit({ character: value })
            }
          }}
        >
          {CHARACTERS.map((character) => (
            <SegmentedControlItem
              key={character}
              value={character}
              label={COPY.characters[character]}
            />
          ))}
        </SegmentedControl>
      </Grid>
      <Text type="supporting" as="p">
        {COPY.characterHint}
      </Text>
      <MotionTokensTable motion={motion} />
    </CmsCard>
  )
}

function EntryCard({ motion, limits, edit }: SectionProps) {
  return (
    <CmsCard title={COPY.entrySection}>
      <Grid columns={3} gap={4}>
        <Knob
          label={COPY.entryDistance}
          value={motion.entryDistancePx}
          range={limits.entryDistancePx}
          step={1}
          format={COPY.pxValue}
          onChange={(entryDistancePx) => {
            edit({ entryDistancePx })
          }}
        />
        <Knob
          label={COPY.stagger}
          value={motion.staggerDelayMs}
          range={limits.staggerDelayMs}
          step={5}
          format={COPY.msValue}
          onChange={(staggerDelayMs) => {
            edit({ staggerDelayMs })
          }}
        />
        <Knob
          label={COPY.lineDelay}
          value={motion.lineDelayMs}
          range={limits.lineDelayMs}
          step={5}
          format={COPY.msValue}
          onChange={(lineDelayMs) => {
            edit({ lineDelayMs })
          }}
        />
      </Grid>
    </CmsCard>
  )
}

function CursorCard({ motion, limits, edit }: SectionProps) {
  const { cursor } = motion
  const editCursor = (change: Partial<MotionFields['cursor']>) => {
    edit({ cursor: { ...cursor, ...change } })
  }
  return (
    <CmsCard title={COPY.cursorSection}>
      <Switch
        label={COPY.cursorEnabled}
        description={COPY.cursorHint}
        value={cursor.isEnabled}
        onChange={(isEnabled) => {
          editCursor({ isEnabled })
        }}
      />
      <Knob
        label={COPY.ringInertia}
        description={COPY.ringInertiaHint}
        value={cursor.ringInertia}
        range={limits.ringInertia}
        step={0.01}
        format={COPY.inertiaValue}
        onChange={(ringInertia) => {
          editCursor({ ringInertia })
        }}
      />
      <Knob
        label={COPY.ringDiameter}
        value={cursor.ringDiameterPx}
        range={limits.ringDiameterPx}
        step={1}
        format={COPY.pxValue}
        onChange={(ringDiameterPx) => {
          editCursor({ ringDiameterPx })
        }}
      />
      <Knob
        label={COPY.linkDiameter}
        value={cursor.linkDiameterPx}
        range={limits.linkDiameterPx}
        step={1}
        format={COPY.pxValue}
        onChange={(linkDiameterPx) => {
          editCursor({ linkDiameterPx })
        }}
      />
      <Knob
        label={COPY.labelDiameter}
        value={cursor.labelDiameterPx}
        range={limits.labelDiameterPx}
        step={1}
        format={COPY.pxValue}
        onChange={(labelDiameterPx) => {
          editCursor({ labelDiameterPx })
        }}
      />
    </CmsCard>
  )
}

function MagnetCard({ motion, limits, edit }: SectionProps) {
  const { magnetic, cardTilt } = motion
  return (
    <CmsCard title={COPY.magneticSection}>
      <Grid columns={2} gap={4}>
        <Knob
          label={COPY.magneticRadius}
          value={magnetic.radiusPx}
          range={limits.magneticRadiusPx}
          step={5}
          format={COPY.pxValue}
          onChange={(radiusPx) => {
            edit({ magnetic: { ...magnetic, radiusPx } })
          }}
        />
        <Knob
          label={COPY.magneticStrength}
          value={magnetic.strength}
          range={limits.magneticStrength}
          step={0.05}
          format={COPY.strengthValue}
          onChange={(strength) => {
            edit({ magnetic: { ...magnetic, strength } })
          }}
        />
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
    </CmsCard>
  )
}

/**
 * Animazioni e cursore (cms-animazioni): tempo and character (the Astryx
 * knobs), the entrances, the cursor, and the magnet and tilt. It owns the
 * values being typed (LEN-05) and hands each change to `onChange` with the
 * whole motion, which the autosave saves. Reduced motion is the reader's:
 * it always wins, so it has no switch here.
 */
export function MotionEditor({
  initialMotion,
  limits,
  onChange,
}: {
  initialMotion: MotionFields
  limits: AppearanceLimits
  onChange: (motion: MotionFields) => void
}) {
  const [motion, setMotion] = useState(initialMotion)
  const edit = (change: Partial<MotionFields>) => {
    const next = { ...motion, ...change }
    setMotion(next)
    onChange(next)
  }
  const section = { motion, limits, edit }

  return (
    <CmsSplit
      wide={
        <>
          <ThemeKnobsCard {...section} />
          <EntryCard {...section} />
        </>
      }
      narrow={
        <>
          <CursorCard {...section} />
          <MagnetCard {...section} />
        </>
      }
    />
  )
}
