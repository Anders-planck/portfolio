import {
  createFileRoute,
  lazyRouteComponent,
  notFound,
} from '@tanstack/react-router'

import { HAS_ENGINE_DEMO } from '../../shared/config/env'
import { toPageHead } from '../../widgets/site-shell/to-page-head'
import { withStageArrival } from '../../widgets/stage/stage-arrival-link'

// The immersive engine demo (ticket 07): placeholder copy, so never indexed
// and never listed in the sitemap; not in the deployed build (404).
export const Route = createFileRoute('/{-$locale}/demo')({
  beforeLoad: () => {
    if (!HAS_ENGINE_DEMO) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the router's signal
      throw notFound()
    }
  },
  head: ({ match }) =>
    withStageArrival(
      toPageHead(match.pathname, ({ immersiveDemo }) => immersiveDemo, {
        isListed: false,
      }),
    ),
  // In the route, not from env.ts, and lazy: else the page is in the build (ADR 0017).
  /* eslint-disable no-restricted-syntax -- the build drops the page's chunk only so */
  ...((import.meta.env.DEV || import.meta.env.VITE_ENGINE_DEMO === 'true') && {
    component: lazyRouteComponent(
      () => import('../../pages/immersive-demo/immersive-demo-page'),
      'ImmersiveDemoPage',
    ),
  }),
  /* eslint-enable no-restricted-syntax */
})
