import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import {
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from 'react'
import { createPortal } from 'react-dom'

import { commitFocusedField } from '../commit-focused-field'
import { CmsIcon } from './cms-icon'
import { CmsPanelSlot } from './cms-panel-slot'
import { CMS_UI_MESSAGES } from './cms-ui-messages'
import { useIsNarrowCms, useIsPhoneCms } from './use-cms-viewport'

export interface CmsPanelProps {
  isOpen: boolean
  /**
   * Which row or section is shown. A new one gets fresh fields, scrolled to
   * the top, and the title takes the focus. Not the title: that may be typed.
   */
  itemKey: string
  title: string
  description?: string
  /** Beside the title: the state of what the panel edits. */
  badge?: ReactNode
  /** The panel's buttons (`size="lg"`), fixed at its foot. */
  footer?: ReactNode
  onClose: () => void
  /** A dialog is open over the phone sheet: one veil only, the dialog's. */
  isUnderDialog?: boolean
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
  const { onClose } = props
  // What a field still holds reaches its draft before the panel goes.
  const close = useCallback(() => {
    commitFocusedField()
    onClose()
  }, [onClose])
  return isPhone ? (
    <PanelSheet {...props} onClose={close} />
  ) : (
    <PanelColumn {...props} onClose={close} />
  )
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
      className={`m-0 max-w-full rounded-b-none shadow-(--cms-sheet-shadow) starting:translate-y-6 ${ENTRANCE} ${props.isUnderDialog === true ? 'backdrop:bg-transparent' : ''}`}
    >
      <PanelBody {...props} />
    </Dialog>
  )
}

/** What can get the focus back: not the panel's own, nor a dialog's button. */
function toOpener(element: Element | null, panel: HTMLElement | null) {
  return element instanceof HTMLElement &&
    element !== document.body &&
    !panel?.contains(element) &&
    element.closest('dialog') === null
    ? element
    : null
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
  const isUnmounted = useRef(false)

  // Before the cleanup below: it then knows the panel left with the layout.
  useEffect(() => {
    isUnmounted.current = false
    return () => {
      isUnmounted.current = true
    }
  }, [])
  useEffect(() => {
    if (!isOpen) {
      return undefined
    }
    const onFocusIn = () => {
      const element = toOpener(document.activeElement, panel.current)
      opener.current = element ?? opener.current
    }
    document.addEventListener('focusin', onFocusIn)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      // Still on the page only when the panel had it, or nothing did.
      if (
        document.activeElement === document.body ||
        panel.current?.contains(document.activeElement)
      ) {
        // A panel that leaves with the layout (a window narrowed for a
        // moment, a full-page picture) comes back open and takes the focus
        // again: the page does not scroll to the opener meanwhile.
        opener.current?.focus({ preventScroll: isUnmounted.current })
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
    // On the window: layers above listen on the document, and one that takes
    // the Escape has marked it by the time it gets here.
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, onClose])

  // Into the panel when it opens, and again when it moves to its slot.
  useEffect(() => {
    if (!isOpen) {
      return
    }
    opener.current =
      toOpener(document.activeElement, panel.current) ?? opener.current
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
  itemKey,
  title,
  description,
  badge,
  footer,
  onClose,
  children,
}: CmsPanelProps) {
  const isPhone = useIsPhoneCms()
  const heading = useRef<HTMLHeadingElement>(null)
  const body = useRef<HTMLElement>(null)
  const shownKey = useRef(itemKey)

  // Another section, by its row or by previous and next: say which. Unless
  // the section opened on one of its fields, which took the focus first.
  useEffect(() => {
    if (shownKey.current !== itemKey && heading.current !== null) {
      shownKey.current = itemKey
      if (body.current?.contains(document.activeElement) === true) {
        return
      }
      heading.current.tabIndex = -1
      heading.current.focus()
    }
  }, [itemKey])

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
        key={itemKey}
        ref={body}
        className={`gap-4.5 min-h-0 flex-1 overflow-y-auto ${isPhone ? 'p-4' : 'px-6 py-4.5'}`}
      >
        {children}
      </VStack>
      {footer !== undefined && footer !== false && footer !== null && (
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
