import { createFileRoute } from '@tanstack/react-router'

import { publishedNotesQueryOptions } from '../../../entities/note/note-query-options'
import { NotesPage } from '../../../pages/notes/notes-page'
import { PageWaitingPage } from '../../../pages/page-waiting/page-waiting-page'
import { BUILT_IN_SEO } from '../../../shared/i18n/to-built-in-seo'
import { readSeo } from '../../../widgets/site-shell/read-seo'
import { toPageHead } from '../../../widgets/site-shell/to-page-head'

export const Route = createFileRoute('/{-$locale}/note/')({
  // Awaiting in the loader renders the published notes on the server.
  loader: async ({ context }) => {
    await context.queryClient.query(publishedNotesQueryOptions())
  },
  head: ({ match, matches }) =>
    toPageHead(match.pathname, BUILT_IN_SEO.notes, {
      seo: readSeo(matches, 'notes'),
    }),
  component: NotesPage,
  pendingComponent: PageWaitingPage,
})
