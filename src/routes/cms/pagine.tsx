import { createFileRoute } from '@tanstack/react-router'

import { CmsPagesPage } from '../../pages/cms-pages/cms-pages-page'

export const Route = createFileRoute('/cms/pagine')({
  component: CmsPagesPage,
})
