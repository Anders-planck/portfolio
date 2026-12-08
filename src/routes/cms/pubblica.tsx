import { createFileRoute } from '@tanstack/react-router'

import { CmsPublishPage } from '../../pages/cms-publish/cms-publish-page'

export const Route = createFileRoute('/cms/pubblica')({
  component: CmsPublishPage,
})
