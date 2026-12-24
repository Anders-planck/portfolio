import { HStack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'

const DOT_VARIANTS = {
  ok: 'success',
  warn: 'warning',
  err: 'error',
  info: 'accent',
  muted: 'neutral',
} as const

export type CmsTone = keyof typeof DOT_VARIANTS

/**
 * How a state takes its room: on one line; wrapping with the dot on its
 * first line, sitting on its line as words do, under the line before; or on
 * one line in a column too narrow, the dot giving way to the words.
 */
const LAYOUTS = {
  line: { align: 'center', row: 'gap-1.75 whitespace-nowrap', dot: '' },
  wrap: {
    align: 'start',
    row: 'inline-flex gap-1.75',
    dot: 'mt-1.25 shrink-0',
  },
  // The theme's dot never shrinks: here it must, so it wins over it.
  squeeze: {
    align: 'center',
    row: 'min-w-0 gap-1.75 whitespace-nowrap',
    dot: 'shrink!',
  },
} as const

/** A state as a coloured dot and its name; the colour never speaks alone. */
export function CmsStatus({
  tone,
  label,
  layout = 'line',
}: {
  tone: CmsTone
  label: string
  layout?: keyof typeof LAYOUTS
}) {
  const look = LAYOUTS[layout]
  return (
    <HStack align={look.align} className={look.row}>
      <StatusDot
        variant={DOT_VARIANTS[tone]}
        label={label}
        aria-hidden
        {...(look.dot !== '' && { className: look.dot })}
      />
      <Text type="body" size="sm" weight="medium">
        {label}
      </Text>
    </HStack>
  )
}
