import { createFileRoute, notFound } from '@tanstack/react-router'

import { CmsPartsPage } from '../../pages/cms-parts/cms-parts-page'
import { HAS_REFERENCE_SCREENS } from '../../shared/config/env'

// Not in the menu nor in the deployed build: the panel and dialog, for the boards Progetto.
export const Route = createFileRoute('/cms/parti')({
  beforeLoad: () => {
    if (!HAS_REFERENCE_SCREENS) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the router's signal
      throw notFound()
    }
  },
  ...(HAS_REFERENCE_SCREENS && { component: CmsPartsPage }),
})
