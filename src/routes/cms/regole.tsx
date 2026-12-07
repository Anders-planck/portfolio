import { createFileRoute } from '@tanstack/react-router'

import { CmsRulesPage } from '../../pages/cms-rules/cms-rules-page'

export const Route = createFileRoute('/cms/regole')({
  component: CmsRulesPage,
})
