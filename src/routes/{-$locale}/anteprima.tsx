import { createFileRoute } from '@tanstack/react-router'

import { HomePreviewPage } from '../../pages/home/home-preview-page'
import { homePreviewSearchSchema } from '../../pages/home/home-preview-search'
import { toPageHead } from '../../widgets/site-shell/to-page-head'

// Home with a draft, from a preview link the CMS opens. Client only (the
// token is checked by an action on every read) and never indexed.
export const Route = createFileRoute('/{-$locale}/anteprima')({
  ssr: false,
  validateSearch: homePreviewSearchSchema,
  head: ({ match }) =>
    toPageHead(
      match.pathname,
      ({ site, homePreview }) => ({
        title: homePreview.title,
        description: site.description,
      }),
      { isListed: false },
    ),
  component: function HomePreviewRoute() {
    return <HomePreviewPage token={Route.useSearch().token} />
  },
})
