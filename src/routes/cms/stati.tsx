import { createFileRoute, notFound } from '@tanstack/react-router'

import { CmsStatesPage } from '../../pages/cms-states/cms-states-page'
import { HAS_REFERENCE_SCREENS } from '../../shared/config/env'

// Not in the menu nor in the deployed build: the shared states, for the boards Stati.
export const Route = createFileRoute('/cms/stati')({
  beforeLoad: () => {
    if (!HAS_REFERENCE_SCREENS) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the router's signal
      throw notFound()
    }
  },
  ...(HAS_REFERENCE_SCREENS && { component: CmsStatesPage }),
})
