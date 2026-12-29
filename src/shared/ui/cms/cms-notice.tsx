import { Link } from '@astryxdesign/core/Link'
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
  /** Where the text gets narrow, the action goes to a line of its own, at its end. */
  isActionWrapping?: boolean
  /** The bold first words of the message. */
  lead?: ReactNode
  /** The rest of it; its own `Text` takes `color="inherit"` for the tone's. */
  children?: ReactNode
}

/**
 * A message that stays on the screen: what happened, or what waits. It never
 * shrinks: in a panel's scrolling column it would be squeezed to its minimum.
 */
export function CmsNotice({
  tone = 'warn',
  icon,
  action,
  isTopAligned = false,
  isActionWrapping = false,
  lead,
  children,
}: CmsNoticeProps) {
  return (
    <HStack
      role={tone === 'err' ? 'alert' : 'status'}
      align={isTopAligned ? 'start' : 'center'}
      wrap={isActionWrapping ? 'wrap' : 'nowrap'}
      className={`min-h-10 shrink-0 gap-2.5 rounded-lg px-3.5 py-2 ${TONES[tone].className}`}
    >
      <CmsIcon name={icon ?? TONES[tone].icon} size="md" />
      <VStack
        className={`min-w-0 ${isActionWrapping ? 'grow basis-60' : 'flex-1'}`}
      >
        <NoticeText lead={lead} isLeading={isActionWrapping}>
          {children}
        </NoticeText>
      </VStack>
      {isActionWrapping ? (
        <HStack gap={2} className="ml-auto">
          {action}
        </HStack>
      ) : (
        action
      )}
    </HStack>
  )
}

/** The bold lead and the rest, in one run of text. */
function NoticeText({
  lead,
  isLeading,
  children,
}: {
  lead: ReactNode
  /** The board's open line height, beside an action that may wrap. */
  isLeading: boolean
  children: ReactNode
}) {
  return (
    <Text
      type="body"
      color="inherit"
      className={isLeading ? 'leading-normal' : ''}
    >
      {lead !== undefined && (
        <Text type="body" weight="semibold" color="inherit">
          {lead}
        </Text>
      )}
      {/* A string keeps its space in the same text run: split apart,
          the words are not set where the boards set them. */}
      {lead !== undefined && typeof children === 'string' ? (
        ` ${children}`
      ) : (
        <>
          {lead !== undefined && children !== undefined && ' '}
          {children}
        </>
      )}
    </Text>
  )
}

/** The link that ends a notice, in the notice's colour, 44px to the touch. */
export function CmsNoticeLink({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      color="inherit"
      weight="semibold"
      hasUnderline
      className="-my-3.5 py-3.5 whitespace-nowrap"
    >
      {children}
    </Link>
  )
}
