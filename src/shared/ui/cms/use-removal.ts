import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

/**
 * The confirmation a delete asks for, and where the focus is around it: it
 * takes the panel's place, so neither end may leave the focus on `body`.
 */
export type Removal = ReturnType<typeof useRemoval>

export function useRemoval(closePanel: () => void) {
  // `leaving` takes the confirmation away while the panel is still closed.
  const [removal, setRemoval] = useState<'asking' | 'leaving' | null>(null)
  const openedFrom = useRef<Element | null>(null)
  const removeButton = useRef<HTMLButtonElement>(null)
  // Where the focus goes once the open row is gone: a neighbour of it.
  const afterRemoval = useRef<HTMLElement | null>(null)

  return {
    removal,
    removeButton,
    /** Keeps the row the panel was opened from. */
    rememberRow: () => {
      openedFrom.current = document.activeElement
    },
    ask: () => {
      const item = openedFrom.current?.closest('li')
      const neighbour = item?.nextElementSibling ?? item?.previousElementSibling
      // With no other row the page's content takes it.
      afterRemoval.current =
        neighbour?.querySelector('button') ?? document.querySelector('main')
      setRemoval('asking')
    },
    cancel: () => {
      // The phone sheet sends focus back to whatever holds it when it
      // reopens: that has to be its row, not the dialog's gone button.
      flushSync(() => {
        setRemoval('leaving')
      })
      if (openedFrom.current instanceof HTMLElement) {
        openedFrom.current.focus()
      }
      // Then back to the button that asked, in the reopened panel.
      flushSync(() => {
        setRemoval(null)
      })
      removeButton.current?.focus()
    },
    finish: () => {
      flushSync(() => {
        setRemoval(null)
        closePanel()
      })
      afterRemoval.current?.focus()
    },
  }
}
