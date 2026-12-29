import { ConvexQueryClient } from '@convex-dev/react-query'
import { QueryClient } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query'
import { getGlobalStartContext } from '@tanstack/react-start'
import { ConvexProvider } from 'convex/react'

import { routeTree } from './routeTree.gen'
import { readConvexUrl } from './shared/config/env'

export function getRouter() {
  const convexQueryClient = new ConvexQueryClient(readConvexUrl())
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        queryKeyHashFn: convexQueryClient.hashFn(),
        queryFn: convexQueryClient.queryFn(),
      },
    },
  })
  convexQueryClient.connect(queryClient)

  // The first client render restores a saved place or goes to the top. A
  // reader who already scrolled the server's page keeps where they are.
  let isFirstRender = true
  const nonce = getGlobalStartContext()?.nonce
  const router = createRouter({
    routeTree,
    defaultPreload: 'intent',
    // Let React Query own caching; Convex keeps the data live.
    defaultPreloadStaleTime: 0,
    context: { queryClient },
    // The request's CSP nonce (src/start.ts); the client reads it from the page.
    ...(nonce !== undefined && { ssr: { nonce } }),
    scrollRestoration: () => {
      const hasScrolled = isFirstRender && window.scrollY !== 0
      isFirstRender = false
      return !hasScrolled
    },
    // Created once per router: it closes over that router's Convex client.
    Wrap: ({ children }) => (
      <ConvexProvider client={convexQueryClient.convexClient}>
        {children}
      </ConvexProvider>
    ),
  })
  setupRouterSsrQueryIntegration({ router, queryClient })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
