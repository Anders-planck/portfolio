// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { api } from '../../../convex/_generated/api'
import { NOTE_ROWS } from '../../entities/note/note-draft.fixture'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { NoteLocaleBars } from './note-locale-bars'

const COPY = CMS_NOTE_MESSAGES.panel

afterEach(cleanup)

test('each language says whether it is on the site, changed or missing', () => {
  const [row] = NOTE_ROWS
  if (!row) {
    throw new Error('fixture row missing')
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  queryClient.setQueryData(
    convexQueryOptions(api.translations.getOverview, {}).queryKey,
    [],
  )
  queryClient.setQueryData(
    convexQueryOptions(api.publishing.getPendingChanges, {}).queryKey,
    {
      findings: [],
      documents: [
        {
          collection: 'note',
          key: row.key,
          title: row.title,
          revision: 1,
          isNew: false,
          isRemoval: false,
          changes: [
            {
              field: 'title',
              locale: 'en',
              before: 'a',
              after: 'b',
            },
          ],
        },
      ],
    },
  )

  render(
    <QueryClientProvider client={queryClient}>
      <NoteLocaleBars row={row} />
    </QueryClientProvider>,
  )

  expect(screen.getAllByText(COPY.locale.published)).toHaveLength(1)
  expect(screen.getAllByText(COPY.locale.unpublished)).toHaveLength(1)
  expect(screen.getAllByText(COPY.locale.missing)).toHaveLength(2)
})
