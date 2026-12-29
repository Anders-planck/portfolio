import {
  createBrowserHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'

import { LeaveGuardProvider } from './leave-guard'

/**
 * Renders `ui` at `path` inside the CMS's leave guard, as the shell does.
 * The browser's history, not a memory one: only it hears a closing tab.
 */
export function renderInLeaveGuard(ui: ReactNode, path: string) {
  window.history.replaceState(null, '', path)
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => <LeaveGuardProvider>{ui}</LeaveGuardProvider>,
    }),
    history: createBrowserHistory(),
  })
  render(<RouterProvider router={router} />)
  return router
}

/** What a closing tab asks the page: true when the browser should warn. */
export function closeTab() {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}
