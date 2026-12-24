import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { CmsNotice } from './cms/cms-notice'
import { useIsPhoneCms } from './cms/use-cms-viewport'

/** A problem worded for the owner: its bold first words if any, then the rest. */
export interface DialogProblem {
  lead?: string
  text: string
}

export interface ConfirmDialogProps {
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  /** A problem to say above the details, already worded for the owner. */
  error?: DialogProblem | null
  /** Keeps the confirm button off, e.g. while what it does is still loading. */
  isConfirmDisabled?: boolean
  /** The confirmed action takes something away: its button says so. */
  isDestructive?: boolean
  onConfirm: () => Promise<void>
  onClose: () => void
  /** What the confirmation will do, shown between the text and the buttons. */
  children?: ReactNode
}

/**
 * A confirmation for an action with consequences the owner should read
 * first (rollback, restoring a version, ending every session). Closing goes
 * through `onClose` only (Escape and the cancel button); the confirm button
 * blocks a second click while it runs. On phones it comes from the bottom.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  error = null,
  isConfirmDisabled = false,
  isDestructive = false,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  const isPhone = useIsPhoneCms()
  return (
    <Dialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose()
        }
      }}
      purpose="form"
      aria-label={title}
      padding={0}
      width={isPhone ? '100%' : 'var(--cms-dialog-width)'}
      {...(isPhone
        ? {
            position: { bottom: 0, start: 0, end: 0 },
            className: 'm-0 max-w-full rounded-b-none',
          }
        : {})}
    >
      <VStack
        gap={4}
        className={`tabular-nums ${isPhone ? 'px-4 py-5' : 'p-6'}`}
      >
        <Heading level={2}>{title}</Heading>
        {error !== null && (
          <CmsNotice tone="err" isTopAligned lead={error.lead}>
            {error.text}
          </CmsNotice>
        )}
        <Text type="body" color="secondary" as="p" className="leading-normal">
          {description}
        </Text>
        {children}
        <HStack gap={2} hAlign="end" className={isPhone ? '*:flex-1' : ''}>
          <Button size="lg" label={cancelLabel} onClick={onClose} />
          <Button
            size="lg"
            label={confirmLabel}
            variant={isDestructive ? 'destructive' : 'primary'}
            // The boards fade a confirm that cannot go a little more.
            className="aria-disabled:opacity-45! disabled:opacity-45!"
            isDisabled={isConfirmDisabled}
            clickAction={onConfirm}
          />
        </HStack>
      </VStack>
    </Dialog>
  )
}
