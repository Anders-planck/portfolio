import { createFileRoute } from '@tanstack/react-router'

import { serveSitemap } from '../widgets/site-shell/serve-sitemap'

// The sitemap of the published site; empty off the production host.
export const Route = createFileRoute('/sitemap.xml')({
  server: { handlers: { GET: ({ request }) => serveSitemap(request) } },
})
