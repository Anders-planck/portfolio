import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Section } from '@astryxdesign/core/Section'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import type {
  AppearanceLimits,
  MotionFields,
} from '../../entities/appearance/appearance-draft'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'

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
  onChange,
}: {
  label: string
  description?: string
  value: number
  range: Range
  step: number
  onChange: (value: number) => void
}) {
  return (
    <NumberInput
      label={label}
      {...(description === undefined ? {} : { description })}
      value={value}
      min={range.min}
      max={range.max}
      step={step}
      onChange={onChange}
    />
  )
}

interface SectionProps {
  motion: MotionFields
  limits: AppearanceLimits
  edit: (change: Partial<MotionFields>) => void
}

function ThemeKnobsSection({ motion, limits, edit }: SectionProps) {
  return (
    <Section>
      <Heading level={2}>{COPY.themeSection}</Heading>
      <Knob
        label={COPY.tempo}
        description={COPY.tempoHint}
        value={motion.tempo}
        range={limits.tempo}
        step={0.05}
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
      <Text type="supporting" as="p">
        {COPY.characterHint}
      </Text>
    </Section>
  )
}

function EntrySection({ motion, limits, edit }: SectionProps) {
  return (
    <Section>
      <Heading level={2}>{COPY.entrySection}</Heading>
      <Knob
        label={COPY.entryDistance}
        value={motion.entryDistancePx}
        range={limits.entryDistancePx}
        step={1}
        onChange={(entryDistancePx) => {
          edit({ entryDistancePx })
        }}
      />
      <Knob
        label={COPY.stagger}
        value={motion.staggerDelayMs}
        range={limits.staggerDelayMs}
        step={5}
        onChange={(staggerDelayMs) => {
          edit({ staggerDelayMs })
        }}
      />
      <Knob
        label={COPY.lineDelay}
        value={motion.lineDelayMs}
        range={limits.lineDelayMs}
        step={5}
        onChange={(lineDelayMs) => {
          edit({ lineDelayMs })
        }}
      />
    </Section>
  )
}

function CursorSection({ motion, limits, edit }: SectionProps) {
  const { cursor } = motion
  const editCursor = (change: Partial<MotionFields['cursor']>) => {
    edit({ cursor: { ...cursor, ...change } })
  }
  return (
    <Section>
      <Heading level={2}>{COPY.cursorSection}</Heading>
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
        onChange={(ringInertia) => {
          editCursor({ ringInertia })
        }}
      />
      <Knob
        label={COPY.ringDiameter}
        value={cursor.ringDiameterPx}
        range={limits.ringDiameterPx}
        step={1}
        onChange={(ringDiameterPx) => {
          editCursor({ ringDiameterPx })
        }}
      />
      <Knob
        label={COPY.linkDiameter}
        value={cursor.linkDiameterPx}
        range={limits.linkDiameterPx}
        step={1}
        onChange={(linkDiameterPx) => {
          editCursor({ linkDiameterPx })
        }}
      />
      <Knob
        label={COPY.labelDiameter}
        value={cursor.labelDiameterPx}
        range={limits.labelDiameterPx}
        step={1}
        onChange={(labelDiameterPx) => {
          editCursor({ labelDiameterPx })
        }}
      />
    </Section>
  )
}

function MagnetSection({ motion, limits, edit }: SectionProps) {
  const { magnetic, cardTilt } = motion
  return (
    <Section>
      <Heading level={2}>{COPY.magneticSection}</Heading>
      <Knob
        label={COPY.magneticRadius}
        value={magnetic.radiusPx}
        range={limits.magneticRadiusPx}
        step={5}
        onChange={(radiusPx) => {
          edit({ magnetic: { ...magnetic, radiusPx } })
        }}
      />
      <Knob
        label={COPY.magneticStrength}
        value={magnetic.strength}
        range={limits.magneticStrength}
        step={0.05}
        onChange={(strength) => {
          edit({ magnetic: { ...magnetic, strength } })
        }}
      />
      <Knob
        label={COPY.tiltPitch}
        value={cardTilt.pitchDeg}
        range={limits.cardTiltPitchDeg}
        step={1}
        onChange={(pitchDeg) => {
          edit({ cardTilt: { ...cardTilt, pitchDeg } })
        }}
      />
      <Knob
        label={COPY.tiltYaw}
        value={cardTilt.yawDeg}
        range={limits.cardTiltYawDeg}
        step={1}
        onChange={(yawDeg) => {
          edit({ cardTilt: { ...cardTilt, yawDeg } })
        }}
      />
    </Section>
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
    <FormLayout>
      <ThemeKnobsSection {...section} />
      <EntrySection {...section} />
      <CursorSection {...section} />
      <MagnetSection {...section} />
    </FormLayout>
  )
}
