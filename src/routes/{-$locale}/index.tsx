import { createFileRoute } from '@tanstack/react-router'

import { homeQueryOptions } from '../../entities/home/home-query-options'
import { HomePage } from '../../pages/home/home-page'
import { toLocaleFromPathname } from '../../shared/i18n/locale'
import { readSeo } from '../../widgets/site-shell/read-seo'
import { toPageHead } from '../../widgets/site-shell/to-page-head'

export const Route = createFileRoute('/{-$locale}/')({
  // Awaiting in the loader renders the published Home on the server.
  loader: async ({ context, location }) => {
    await context.queryClient.query(
      homeQueryOptions(toLocaleFromPathname(location.pathname)),
    )
  },
  head: ({ match, matches }) =>
    toPageHead(
      match.pathname,
      ({ site }) => ({
        title: site.name,
        description: site.description,
      }),
      { seo: readSeo(matches, 'home') },
    ),
  component: HomePage,
})
