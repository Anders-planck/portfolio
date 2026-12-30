import { createFileRoute } from '@tanstack/react-router'

import { PageWaitingPage } from '../../../pages/page-waiting/page-waiting-page'
import { loadProjectPage } from '../../../pages/project/load-project-page'
import { ProjectPage } from '../../../pages/project/project-page'
import { toLocaleFromPathname } from '../../../shared/i18n/locale'
import { toDetailPageHead } from '../../../widgets/site-shell/to-detail-page-head'
import { withStageArrival } from '../../../widgets/stage/stage-arrival-link'

export const Route = createFileRoute('/{-$locale}/lavori/$slug')({
  // Awaited on the server; an unknown or hidden project is the 404 page.
  loader: ({ context, params, location }) =>
    loadProjectPage(
      context.queryClient,
      params.slug,
      toLocaleFromPathname(location.pathname),
      location.searchStr,
    ),
  head: (context) => withStageArrival(toDetailPageHead('project', context)),
  component: ProjectRoute,
  pendingComponent: PageWaitingPage,
})

function ProjectRoute() {
  return <ProjectPage projectKey={Route.useLoaderData().key} />
}
