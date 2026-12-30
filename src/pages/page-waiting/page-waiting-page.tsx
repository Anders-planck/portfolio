import { useLayoutEffect } from 'react'

import { useMessages } from '../../shared/i18n/use-messages'
import { StatePage } from '../../widgets/state-page/state-page'

/**
 * Shows the wait from its top, wherever the reader was on the page before.
 * The router still counts that page as the current one: it must not hear this
 * scroll, or who gives up and goes back would find that page at its top.
 */
function useTopOfWait() {
  useLayoutEffect(() => {
    const hideFromRouter = (event: Event) => {
      event.stopImmediatePropagation()
    }
    window.addEventListener('scroll', hideFromRouter, { capture: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
    return () => {
      window.removeEventListener('scroll', hideFromRouter, { capture: true })
    }
  }, [])
}

/**
 * What a public page shows while it takes more than a second to load (the
 * router's `defaultPendingMs`), board Attesa: one line, announced, and the
 * portrait waiting with its coffee.
 */
export function PageWaitingPage() {
  const { pageWaiting } = useMessages()
  useTopOfWait()
  return <StatePage title={pageWaiting.title} gesture="attesa" isStatus />
}
