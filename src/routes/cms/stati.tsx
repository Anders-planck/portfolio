import { createFileRoute } from '@tanstack/react-router'

import { CmsStatesPage } from '../../pages/cms-states/cms-states-page'

// Not in the menu: the reference of the shared states, for the boards Stati.
export const Route = createFileRoute('/cms/stati')({
  component: CmsStatesPage,
})
