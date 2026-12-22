import { createFileRoute } from '@tanstack/react-router'

import { serveFeed } from '../../../widgets/site-shell/serve-feed'

// The RSS feed of the published notes, one per language.
export const Route = createFileRoute('/{-$locale}/note/rss.xml')({
  server: {
    handlers: {
      GET: ({ request, params }) => serveFeed(request, params.locale),
    },
  },
})
