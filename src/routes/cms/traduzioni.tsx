import { createFileRoute } from '@tanstack/react-router'

import { CmsTranslationsPage } from '../../pages/cms-translations/cms-translations-page'

export const Route = createFileRoute('/cms/traduzioni')({
  component: CmsTranslationsPage,
})
