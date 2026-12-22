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

/** A state as a coloured dot and its name; the colour never speaks alone. */
export function CmsStatus({ tone, label }: { tone: CmsTone; label: string }) {
  return (
    <HStack align="center" className="gap-1.75 whitespace-nowrap">
      <StatusDot variant={DOT_VARIANTS[tone]} label={label} aria-hidden />
      <Text type="body" size="sm" weight="medium">
        {label}
      </Text>
    </HStack>
  )
}
