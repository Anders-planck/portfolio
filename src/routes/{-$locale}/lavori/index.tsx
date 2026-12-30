import { createFileRoute } from '@tanstack/react-router'

import { projectCardsQueryOptions } from '../../../entities/project/project-query-options'
import { PageWaitingPage } from '../../../pages/page-waiting/page-waiting-page'
import { ProjectsPage } from '../../../pages/projects/projects-page'
import { toLocaleFromPathname } from '../../../shared/i18n/locale'
import { BUILT_IN_SEO } from '../../../shared/i18n/to-built-in-seo'
import { readSeo } from '../../../widgets/site-shell/read-seo'
import { toPageHead } from '../../../widgets/site-shell/to-page-head'

export const Route = createFileRoute('/{-$locale}/lavori/')({
  // Awaiting in the loader renders the shown projects on the server.
  loader: async ({ context, location }) => {
    await context.queryClient.query(
      projectCardsQueryOptions(toLocaleFromPathname(location.pathname)),
    )
  },
  head: ({ match, matches }) =>
    toPageHead(match.pathname, BUILT_IN_SEO.projects, {
      seo: readSeo(matches, 'projects'),
    }),
  component: ProjectsPage,
  pendingComponent: PageWaitingPage,
})
