import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { CmsIcon, type CmsIconName } from './cms-icon'

export type CmsNoticeTone = 'warn' | 'ok' | 'info' | 'err'

const TONES: Record<CmsNoticeTone, { icon: CmsIconName; className: string }> = {
  warn: {
    icon: 'warning',
    className: 'bg-warning-muted text-on-warning-muted',
  },
  ok: { icon: 'success', className: 'bg-success-muted text-on-success-muted' },
  info: { icon: 'info', className: 'bg-info-muted text-on-info-muted' },
  err: { icon: 'error', className: 'bg-error-muted text-on-error-muted' },
}

export interface CmsNoticeProps {
  tone?: CmsNoticeTone
  /** Instead of the tone's own icon, e.g. a clock for a scheduled publish. */
  icon?: CmsIconName
  /** A link or button at the end of the line. */
  action?: ReactNode
  /** The icon stays on the first line when the text wraps. */
  isTopAligned?: boolean
  /** `Text` with `color="inherit"`, so it takes the tone's colour. */
  children: ReactNode
}

/** A message that stays on the screen: what happened, or what waits. */
export function CmsNotice({
  tone = 'warn',
  icon,
  action,
  isTopAligned = false,
  children,
}: CmsNoticeProps) {
  return (
    <HStack
      role={tone === 'err' ? 'alert' : 'status'}
      align={isTopAligned ? 'start' : 'center'}
      className={`min-h-10 gap-2.5 rounded-lg px-3.5 py-2 ${TONES[tone].className}`}
    >
      <CmsIcon name={icon ?? TONES[tone].icon} size="md" />
      <VStack className="min-w-0 flex-1">
        <Text type="body" color="inherit">
          {children}
        </Text>
      </VStack>
      {action}
    </HStack>
  )
}
