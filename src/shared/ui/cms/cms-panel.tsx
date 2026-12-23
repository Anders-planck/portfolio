import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { useFocusTrap } from '@astryxdesign/core/hooks'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { type ReactNode, useContext, useEffect } from 'react'
import { createPortal } from 'react-dom'

import { CmsIcon } from './cms-icon'
import { CmsPanelSlot } from './cms-panel-slot'
import { CMS_UI_MESSAGES } from './cms-ui-messages'
import { useIsNarrowCms, useIsPhoneCms } from './use-cms-viewport'

export interface CmsPanelProps {
  isOpen: boolean
  title: string
  description?: string
  /** Beside the title: the state of what the panel edits. */
  badge?: ReactNode
  /** The panel's buttons (`size="lg"`), fixed at its foot. */
  footer?: ReactNode
  onClose: () => void
  children: ReactNode
}

/**
 * The details of a row: a column on the right, a bottom sheet on phones.
 * Focus goes in when it opens, Tab stays in, Escape and the close button
 * leave it, and focus returns to what opened it.
 */
export function CmsPanel(props: CmsPanelProps) {
  const isPhone = useIsPhoneCms()
  return isPhone ? <PanelSheet {...props} /> : <PanelColumn {...props} />
}

function PanelSheet(props: CmsPanelProps) {
  return (
    <Dialog
      isOpen={props.isOpen}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          props.onClose()
        }
      }}
      aria-label={props.title}
      padding={0}
      width="100%"
      maxHeight="calc(100dvh - 3.5rem)"
      position={{ bottom: 0, start: 0, end: 0 }}
      className="m-0 max-w-full rounded-b-none"
    >
      <PanelBody {...props} />
    </Dialog>
  )
}

function PanelColumn(props: CmsPanelProps) {
  const slot = useContext(CmsPanelSlot)
  const isNarrow = useIsNarrowCms()
  const { containerRef, focusFirst } = useFocusTrap({
    isActive: props.isOpen,
    onEscape: props.onClose,
  })

  useEffect(() => {
    if (props.isOpen) {
      focusFirst()
    }
  }, [props.isOpen, slot, focusFirst])

  if (!props.isOpen) {
    return null
  }
  const column = (
    <VStack
      as="aside"
      ref={(element) => {
        containerRef.current = element
      }}
      aria-label={props.title}
      className={
        isNarrow
          ? // Under the content, and over the menu, which stays in the window.
            'border-border-strong bg-surface relative z-10 w-full rounded-t-xl border-t shadow-md'
          : 'border-border-strong bg-surface sticky top-0 h-dvh w-115 shrink-0 self-start border-l'
      }
    >
      <PanelBody {...props} />
    </VStack>
  )
  return slot === null ? column : createPortal(column, slot)
}

function PanelBody({
  title,
  description,
  badge,
  footer,
  onClose,
  children,
}: CmsPanelProps) {
  const isPhone = useIsPhoneCms()
  return (
    <VStack className="min-h-0 flex-1">
      <HStack
        align="start"
        className={`gap-2.5 border-border border-b ${isPhone ? 'px-4 pt-4.5 pb-3.5' : 'px-6 pt-5.5 pb-4'}`}
      >
        <VStack className="min-w-0 flex-1">
          <Heading level={2}>{title}</Heading>
          {description !== undefined && (
            <Text
              type="body"
              size="sm"
              color="secondary"
              as="p"
              className="mt-1"
            >
              {description}
            </Text>
          )}
        </VStack>
        {badge}
        <Button
          isIconOnly
          icon={<CmsIcon name="close" size="md" />}
          label={CMS_UI_MESSAGES.close}
          onClick={onClose}
        />
      </HStack>
      <VStack
        className={`gap-4.5 min-h-0 flex-1 overflow-y-auto ${isPhone ? 'p-4' : 'px-6 py-4.5'}`}
      >
        {children}
      </VStack>
      {footer !== undefined && (
        <HStack
          gap={2}
          className={`border-border bg-surface border-t ${isPhone ? 'px-4 pt-3 pb-5' : 'px-6 py-3.5'}`}
        >
          {footer}
        </HStack>
      )}
    </VStack>
  )
}
