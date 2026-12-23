import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { type ReactNode, useContext, useEffect, useRef } from 'react'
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
 * Focus goes in when it opens and to the title when it moves to another
 * section; Escape and the close button leave it, and focus returns. The sheet
 * is modal; the column is not.
 */
export function CmsPanel(props: CmsPanelProps) {
  const isPhone = useIsPhoneCms()
  return isPhone ? <PanelSheet {...props} /> : <PanelColumn {...props} />
}

/** How the panel comes in: 280ms, nothing with reduced motion. */
const ENTRANCE =
  'transition-all duration-280 ease-(--cms-panel-ease) starting:opacity-0 motion-reduce:transition-none'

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
      maxHeight="calc(100dvh - var(--spacing-12) - var(--spacing-2))"
      position={{ bottom: 0, start: 0, end: 0 }}
      className={`m-0 max-w-full rounded-b-none starting:translate-y-6 ${ENTRANCE}`}
    >
      <PanelBody {...props} />
    </Dialog>
  )
}

/**
 * The panel as a column: not modal, so another row can be opened from it.
 * Focus moves in, Escape closes it and focus returns to what opened it.
 */
function PanelColumn(props: CmsPanelProps) {
  const { isOpen, onClose } = props
  const slot = useContext(CmsPanelSlot)
  const isNarrow = useIsNarrowCms()
  const panel = useRef<HTMLElement | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }
    const remember = (element: Element | null) => {
      if (
        element instanceof HTMLElement &&
        element !== document.body &&
        !panel.current?.contains(element)
      ) {
        opener.current = element
      }
    }
    const onFocusIn = () => {
      remember(document.activeElement)
    }
    document.addEventListener('focusin', onFocusIn)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      // Still on the page only when the panel had it, or nothing did.
      if (
        document.activeElement === document.body ||
        panel.current?.contains(document.activeElement)
      ) {
        opener.current?.focus()
      }
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }
    const onKeyDown = (event: KeyboardEvent) => {
      // A dialog or a menu over the panel takes its own Escape.
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        document.querySelector('dialog[open]') === null
      ) {
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, onClose])

  // Into the panel when it opens, and again when it moves to its slot.
  useEffect(() => {
    if (!isOpen) {
      return
    }
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== document.body) {
      if (!panel.current?.contains(active)) {
        opener.current = active
      }
    }
    panel.current?.querySelector('button')?.focus()
  }, [isOpen, slot])

  if (!isOpen) {
    return null
  }
  const column = (
    <VStack
      as="aside"
      ref={(element) => {
        panel.current = element
      }}
      aria-label={props.title}
      className={`border-border-strong bg-surface ${ENTRANCE} ${
        isNarrow
          ? // Under the content, and over the menu, which stays in the window.
            'relative z-10 w-full rounded-t-xl border-t shadow-md starting:translate-y-6'
          : 'sticky top-0 h-dvh w-115 shrink-0 self-start border-l starting:translate-x-6'
      }`}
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
  const heading = useRef<HTMLHeadingElement>(null)
  const shownTitle = useRef(title)

  // Another section, by its row or by previous and next: say which.
  useEffect(() => {
    if (shownTitle.current !== title && heading.current !== null) {
      shownTitle.current = title
      heading.current.tabIndex = -1
      heading.current.focus()
    }
  }, [title])

  return (
    <VStack className="min-h-0 flex-1">
      <HStack
        align="start"
        className={`gap-2.5 border-border border-b ${isPhone ? 'px-4 pt-4.5 pb-3.5' : 'px-6 pt-5.5 pb-4'}`}
      >
        <VStack className="min-w-0 flex-1">
          <Heading level={2} ref={heading}>
            {title}
          </Heading>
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
