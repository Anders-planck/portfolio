import { createFileRoute } from '@tanstack/react-router'

import { percorsoQueryOptions } from '../../entities/percorso/percorso-query-options'
import { PageWaitingPage } from '../../pages/page-waiting/page-waiting-page'
import { PercorsoPage } from '../../pages/percorso/percorso-page'
import { toLocaleFromPathname } from '../../shared/i18n/locale'
import { BUILT_IN_SEO } from '../../shared/i18n/to-built-in-seo'
import { readSeo } from '../../widgets/site-shell/read-seo'
import { toPageHead } from '../../widgets/site-shell/to-page-head'
import { withStageArrival } from '../../widgets/stage/stage-arrival-link'

export const Route = createFileRoute('/{-$locale}/percorso')({
  // Awaiting in the loader renders the published Percorso on the server.
  loader: async ({ context, location }) => {
    await context.queryClient.query(
      percorsoQueryOptions(toLocaleFromPathname(location.pathname)),
    )
  },
  head: ({ match, matches }) =>
    withStageArrival(
      toPageHead(match.pathname, BUILT_IN_SEO.careerPath, {
        seo: readSeo(matches, 'careerPath'),
      }),
    ),
  component: PercorsoPage,
  pendingComponent: PageWaitingPage,
})
