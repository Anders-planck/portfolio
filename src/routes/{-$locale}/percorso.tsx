import { createFileRoute } from '@tanstack/react-router'

import { percorsoQueryOptions } from '../../entities/percorso/percorso-query-options'
import { PercorsoPage } from '../../pages/percorso/percorso-page'
import { toLocaleFromPathname } from '../../shared/i18n/locale'
import { toPageHead } from '../../widgets/site-shell/to-page-head'

export const Route = createFileRoute('/{-$locale}/percorso')({
  // Awaiting in the loader renders the published Percorso on the server.
  loader: async ({ context, location }) => {
    await context.queryClient.query(
      percorsoQueryOptions(toLocaleFromPathname(location.pathname)),
    )
  },
  head: ({ match }) =>
    toPageHead(match.pathname, ({ site, percorso }) => ({
      title: `${percorso.title} · ${site.name}`,
      description: percorso.description,
    })),
  component: PercorsoPage,
})
