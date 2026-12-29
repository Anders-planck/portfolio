import { createFileRoute, notFound } from '@tanstack/react-router'

import { ImmersiveDemoPage } from '../../pages/immersive-demo/immersive-demo-page'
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
      toPageHead(
        match.pathname,
        ({ immersiveDemo }) => ({
          title: immersiveDemo.title,
          description: immersiveDemo.description,
        }),
        { isListed: false },
      ),
    ),
  ...(HAS_ENGINE_DEMO && { component: ImmersiveDemoPage }),
})
