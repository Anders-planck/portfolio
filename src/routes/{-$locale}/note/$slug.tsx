import { createFileRoute } from '@tanstack/react-router'

import { loadNotePage } from '../../../pages/note/load-note-page'
import { NotePage } from '../../../pages/note/note-page'
import { PageWaitingPage } from '../../../pages/page-waiting/page-waiting-page'
import { toLocaleFromPathname } from '../../../shared/i18n/locale'
import { toDetailPageHead } from '../../../widgets/site-shell/to-detail-page-head'

export const Route = createFileRoute('/{-$locale}/note/$slug')({
  // Awaited on the server; an unknown or unpublished slug is the 404 page.
  loader: ({ context, params, location }) =>
    loadNotePage(
      context.queryClient,
      params.slug,
      toLocaleFromPathname(location.pathname),
      location.searchStr,
    ),
  head: (context) => toDetailPageHead('note', context),
  component: NoteRoute,
  pendingComponent: PageWaitingPage,
})

function NoteRoute() {
  return <NotePage slug={Route.useLoaderData().key} />
}
