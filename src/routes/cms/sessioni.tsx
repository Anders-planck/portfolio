import { createFileRoute } from '@tanstack/react-router'

import { CmsSessionsPage } from '../../pages/cms-sessions/cms-sessions-page'

export const Route = createFileRoute('/cms/sessioni')({
  component: CmsSessionsPage,
})
