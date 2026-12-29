import {
  createFileRoute,
  lazyRouteComponent,
  notFound,
} from '@tanstack/react-router'

import { HAS_REFERENCE_SCREENS } from '../../shared/config/env'

// Not in the menu nor in the deployed build: the shared states, for the boards Stati.
export const Route = createFileRoute('/cms/stati')({
  beforeLoad: () => {
    if (!HAS_REFERENCE_SCREENS) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the router's signal
      throw notFound()
    }
  },
  // In the route, not from env.ts, and lazy: else the page is in the build (ADR 0017).
  /* eslint-disable no-restricted-syntax -- the build drops the page's chunk only so */
  ...((import.meta.env.DEV ||
    import.meta.env.VITE_CMS_REFERENCE === 'true') && {
    component: lazyRouteComponent(
      () => import('../../pages/cms-states/cms-states-page'),
      'CmsStatesPage',
    ),
  }),
  /* eslint-enable no-restricted-syntax */
})
