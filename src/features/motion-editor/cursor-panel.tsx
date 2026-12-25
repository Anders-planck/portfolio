import { Center } from '@astryxdesign/core/Center'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'

import type { MotionFields } from '../../entities/appearance/appearance-draft'
import { toWideCursorDiameterPx } from '../../entities/appearance/to-wide-cursor-diameter-px'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CursorLabels, type LabelHold, SITE_WORDS } from './cursor-labels'
import { Knob } from './knob'
import type { MotionSectionProps } from './motion-section'

const COPY = CMS_MOTION_MESSAGES

/** The dot with its ring, and the ring grown over a project, at their sizes. */
function CursorDrawing({ motion }: { motion: MotionFields }) {
  const { cursor } = motion
  const ring = cursor.ringDiameterPx
  const label = toWideCursorDiameterPx(cursor.labelDiameterPx)
  const word = motion.cursorLabels.slab || SITE_WORDS.slab
  return (
    <HStack
      role="img"
      aria-label={COPY.cursorHint}
      align="center"
      justify="center"
      className="gap-7 bg-muted h-42.5 shrink-0 rounded-lg"
    >
      <Center
        className="rounded-full border-(length:--border-width-cursor-ring) border-(--color-text-primary)"
        style={{ width: ring, height: ring }}
      >
        <Center className="size-1.5 rounded-full bg-(--color-text-primary)">
          {null}
        </Center>
      </Center>
      {/* The ring over a slab in the board's type, as wide as the site's: the
          unseen word in the site's type sizes the pill, the board's lies on it. */}
      <Center
        className="cursor-pill relative bg-accent text-on-accent rounded-(--radius-full)"
        style={{ width: label, height: label }}
      >
        <Text
          type="label"
          className="cursor-word invisible h-0 overflow-hidden"
        >
          {word}
        </Text>
        <Center className="absolute inset-0">
          <Text type="body" size="sm" weight="semibold" color="inherit">
            {word}
          </Text>
        </Center>
      </Center>
    </HStack>
  )
}

/** The cursor: whether it is drawn, how the ring follows and what it says where. */
export function CursorPanel({
  motion,
  limits,
  labelHold,
  edit,
}: MotionSectionProps & { labelHold: LabelHold }) {
  const { cursor } = motion
  const editCursor = (change: Partial<MotionFields['cursor']>) => {
    edit({ cursor: { ...cursor, ...change } })
  }
  return (
    <>
      <Switch
        className="min-h-6 py-0"
        label={COPY.cursorEnabled}
        labelPosition="start"
        labelSpacing="spread"
        value={cursor.isEnabled}
        onChange={(isEnabled) => {
          editCursor({ isEnabled })
        }}
      />
      <VStack gap={1.5}>
        <CursorDrawing motion={motion} />
        <Text type="body" size="xsm" color="secondary" as="p">
          {COPY.cursorHint}
        </Text>
      </VStack>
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
      <CursorLabels
        motion={motion}
        limits={limits}
        labelHold={labelHold}
        onChange={(cursorLabels) => {
          edit({ cursorLabels })
        }}
      />
    </>
  )
}
