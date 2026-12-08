import { createFileRoute } from '@tanstack/react-router'

import { serveRobots } from '../widgets/site-shell/serve-sitemap'

// Crawlers read the site on the production host only.
export const Route = createFileRoute('/robots.txt')({
  server: { handlers: { GET: ({ request }) => serveRobots(request) } },
})
