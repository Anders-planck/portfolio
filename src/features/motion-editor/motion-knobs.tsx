import { Grid } from '@astryxdesign/core/Grid'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { MotionFields } from '../../entities/appearance/appearance-draft'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { Knob } from './knob'
import type { MotionSectionProps } from './motion-section'

const COPY = CMS_MOTION_MESSAGES
const CHARACTERS = ['crisp', 'standard', 'expressive'] as const

function isCharacter(value: string): value is MotionFields['character'] {
  return CHARACTERS.some((character) => character === value)
}

/** The two Astryx knobs: tempo and character. */
export function MotionKnobs({ motion, limits, edit }: MotionSectionProps) {
  return (
    <Grid
      columns={{ minWidth: 230, repeat: 'fit' }}
      gap={5}
      className="border-border shrink-0 rounded-lg border p-4"
    >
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
      <VStack gap={1.5}>
        <Text size="sm" weight="semibold" aria-hidden>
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
        <Text type="body" size="xsm" color="secondary" as="p">
          {COPY.characterHint}
        </Text>
      </VStack>
    </Grid>
  )
}
