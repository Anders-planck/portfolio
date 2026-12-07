import { createFileRoute } from '@tanstack/react-router'

import { CmsProjectsPage } from '../../../pages/cms-projects/cms-projects-page'

export const Route = createFileRoute('/cms/progetti/')({
  component: CmsProjectsPage,
})
