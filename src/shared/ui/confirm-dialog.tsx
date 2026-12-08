import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import {
  HStack,
  Layout,
  LayoutContent,
  LayoutFooter,
  VStack,
} from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

export interface ConfirmDialogProps {
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  /** A problem to say above the details, already worded for the owner. */
  error?: string | null
  /** Keeps the confirm button off, e.g. while what it does is still loading. */
  isConfirmDisabled?: boolean
  onConfirm: () => Promise<void>
  onClose: () => void
  /** What the confirmation will do, shown between the text and the buttons. */
  children?: ReactNode
}

/**
 * A confirmation for an action with consequences the owner should read
 * first (rollback, restoring a version, ending every session). Closing goes
 * through `onClose` only (Escape, the close button and the cancel button);
 * the confirm button blocks a second click while it runs.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  error = null,
  isConfirmDisabled = false,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  return (
    <Dialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose()
        }
      }}
      purpose="form"
    >
      <Layout
        header={<DialogHeader title={title} onOpenChange={onClose} />}
        content={
          <LayoutContent>
            <VStack gap={4}>
              {error !== null && <Banner status="error" title={error} />}
              <Text type="body" as="p">
                {description}
              </Text>
              {children}
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack gap={2} hAlign="end">
              <Button label={cancelLabel} onClick={onClose} />
              <Button
                label={confirmLabel}
                variant="primary"
                isDisabled={isConfirmDisabled}
                clickAction={onConfirm}
              />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  )
}
