import { createFileRoute } from '@tanstack/react-router'

import { loadProjectPage } from '../../../pages/project/load-project-page'
import { ProjectPage } from '../../../pages/project/project-page'
import { toLocaleFromPathname } from '../../../shared/i18n/locale'
import { toPageHead } from '../../../widgets/site-shell/to-page-head'

export const Route = createFileRoute('/{-$locale}/lavori/$slug')({
  // Awaited on the server; an unknown or hidden project is the 404 page.
  loader: ({ context, params, location }) =>
    loadProjectPage(
      context.queryClient,
      params.slug,
      toLocaleFromPathname(location.pathname),
    ),
  head: ({ match, loaderData }) =>
    toPageHead(match.pathname, () => ({
      title: loaderData?.title ?? '',
      description: loaderData?.description ?? '',
    })),
  component: ProjectRoute,
})

function ProjectRoute() {
  return <ProjectPage projectKey={Route.useParams().slug} />
}
