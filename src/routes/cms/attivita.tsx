import { createFileRoute } from '@tanstack/react-router'

import { CmsActivityPage } from '../../pages/cms-activity/cms-activity-page'

export const Route = createFileRoute('/cms/attivita')({
  component: CmsActivityPage,
})
