import { createFileRoute } from '@tanstack/react-router'

import { CmsThemePage } from '../../pages/cms-theme/cms-theme-page'

export const Route = createFileRoute('/cms/tema')({
  component: CmsThemePage,
})
