import { createFileRoute } from '@tanstack/react-router'

import { CmsTrashPage } from '../../pages/cms-trash/cms-trash-page'

export const Route = createFileRoute('/cms/cestino')({
  component: CmsTrashPage,
})
