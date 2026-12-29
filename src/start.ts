import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from '@tanstack/react-start'

import { readConvexUrl, readMediaOrigins } from './shared/config/env'
import {
  createNonce,
  setSecurityHeaders,
} from './shared/server/security-headers'

// Every response gets the security headers, with a nonce of its own that
// getRouter (src/router.tsx) puts on the page's scripts.
const securityHeaders = createMiddleware().server(async ({ next }) => {
  const nonce = createNonce()
  const handled = await next({ context: { nonce } })
  setSecurityHeaders(handled.response.headers, nonce, {
    convexUrl: readConvexUrl(),
    ...readMediaOrigins(),
  })
  return handled
})

export const startInstance = createStart(() => ({
  requestMiddleware: [
    // Start's default for server functions, which a request middleware replaces.
    createCsrfMiddleware({
      filter: ({ handlerType }) => handlerType === 'serverFn',
    }),
    securityHeaders,
  ],
}))
