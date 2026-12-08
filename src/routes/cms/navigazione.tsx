import { createFileRoute } from '@tanstack/react-router'

import { CmsNavigationPage } from '../../pages/cms-navigation/cms-navigation-page'

export const Route = createFileRoute('/cms/navigazione')({
  component: CmsNavigationPage,
})
