import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'

import { redirectToCanonicalAddress } from '../entities/redirect/redirect-to-canonical-address'
import { NotFoundPage } from '../pages/not-found/not-found-page'
import globalsCss from '../styles/globals.css?url'
import { loadRedirectRules } from '../widgets/site-shell/load-redirect-rules'
import { loadSiteShell } from '../widgets/site-shell/load-site-shell'
import { SiteDocument } from '../widgets/site-shell/site-document'
import { toShellHead } from '../widgets/site-shell/to-shell-head'
import { ArrivalScript } from '../widgets/stage/arrival-script'

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  beforeLoad: async ({ context, location }) => {
    redirectToCanonicalAddress(
      location,
      await loadRedirectRules(context.queryClient),
    )
  },
  // On the server, so the first paint already has the params (ADR 0010).
  loader: ({ context, location }) =>
    loadSiteShell(context.queryClient, location.pathname),
  head: ({ matches, loaderData }) => {
    const shellHead = toShellHead({ matches, shell: loaderData })
    return {
      meta: shellHead.meta,
      // globals.css must be the first stylesheet: it declares the cascade-layer
      // order. The theme CSS imported by astryx-themes is linked after it.
      links: [{ rel: 'stylesheet', href: globalsCss }, ...shellHead.links],
    }
  },
  notFoundComponent: NotFoundPage,
  component: RootDocument,
})

function RootDocument() {
  return (
    <SiteDocument>
      <Outlet />
      {/* After the outlet, so after its inline scroll restoration. */}
      <ArrivalScript />
    </SiteDocument>
  )
}
