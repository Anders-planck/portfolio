import { createFileRoute } from '@tanstack/react-router'

import { CmsHistoryPage } from '../../pages/cms-history/cms-history-page'

export const Route = createFileRoute('/cms/cronologia')({
  component: CmsHistoryPage,
})
