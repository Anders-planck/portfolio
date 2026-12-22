import { Grid } from '@astryxdesign/core/Grid'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { VStack } from '@astryxdesign/core/Stack'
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
import { CursorCard } from './cursor-card'
import { Knob } from './knob'
import { MotionTokensTable } from './motion-tokens-table'

const COPY = CMS_MOTION_MESSAGES
const CHARACTERS = ['crisp', 'standard', 'expressive'] as const

function isCharacter(value: string): value is MotionFields['character'] {
  return CHARACTERS.some((character) => character === value)
}

interface SectionProps {
  motion: MotionFields
  limits: AppearanceLimits
  edit: (change: Partial<MotionFields>) => void
}

function ThemeKnobsCard({ motion, limits, edit }: SectionProps) {
  return (
    <CmsCard title={COPY.themeSection}>
      <Grid columns={1} gap={4} className="cms-split:grid-cols-2">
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
        <VStack gap={1}>
          <Text weight="semibold" aria-hidden>
            {COPY.character}
          </Text>
          <SegmentedControl
            label={COPY.character}
            className="w-full"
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
        </VStack>
      </Grid>
      <MotionTokensTable motion={motion} />
    </CmsCard>
  )
}

const ENTRY_SWITCHES = [
  { field: 'titleLines', label: COPY.entryTitleLines },
  { field: 'staggeredLists', label: COPY.entryStaggeredLists },
  { field: 'readingBar', label: COPY.entryReadingBar },
  { field: 'tocFollowsScroll', label: COPY.entryTocFollows },
] as const

function EntryCard({ motion, limits, edit }: SectionProps) {
  return (
    <CmsCard title={COPY.entrySection}>
      <Grid columns={1} gap={4} className="cms-split:grid-cols-3">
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
          step={1}
          format={COPY.msValue}
          onChange={(staggerDelayMs) => {
            edit({ staggerDelayMs })
          }}
        />
        <Knob
          label={COPY.lineDelay}
          value={motion.lineDelayMs}
          range={limits.lineDelayMs}
          step={1}
          format={COPY.msValue}
          onChange={(lineDelayMs) => {
            edit({ lineDelayMs })
          }}
        />
      </Grid>
      {ENTRY_SWITCHES.map(({ field, label }) => (
        <Switch
          key={field}
          label={label}
          value={motion.entries[field]}
          onChange={(isOn) => {
            edit({ entries: { ...motion.entries, [field]: isOn } })
          }}
        />
      ))}
    </CmsCard>
  )
}

function MagnetCard({ motion, limits, edit }: SectionProps) {
  const { magnetic, cardTilt } = motion
  return (
    <CmsCard title={COPY.magneticSection}>
      <Grid
        columns={1}
        gap={4}
        className="cms-split:grid-cols-(--cms-magnet-columns)"
      >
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
      </Grid>
      <Grid columns={1} gap={4} className="cms-split:grid-cols-2">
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

/** The rules that always apply: text, not switches (resolution 18). */
function AccessibilityCard() {
  return (
    <CmsCard title={COPY.accessibilitySection}>
      {COPY.accessibilityRules.map(({ title, note }) => (
        <VStack key={title} gap={0}>
          <Text weight="bold">{title}</Text>
          <Text type="supporting" as="p">
            {note}
          </Text>
        </VStack>
      ))}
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
          <AccessibilityCard />
        </>
      }
    />
  )
}
