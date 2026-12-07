import { createFileRoute } from '@tanstack/react-router'

import { CmsScenePage } from '../../pages/cms-scene/cms-scene-page'

export const Route = createFileRoute('/cms/scena')({
  component: CmsScenePage,
})
