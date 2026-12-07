import { createFileRoute } from '@tanstack/react-router'

import { CmsProjectPage } from '../../../pages/cms-project/cms-project-page'

export const Route = createFileRoute('/cms/progetti/$key')({
  component: ProjectEditorRoute,
})

function ProjectEditorRoute() {
  return <CmsProjectPage projectKey={Route.useParams().key} />
}
