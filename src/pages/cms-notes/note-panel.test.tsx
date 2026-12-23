// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  noteDraftQueryOptions,
  type NoteRow,
} from '../../entities/note/note-draft'
import {
  EDITABLE_NOTE,
  NOTE_ROWS,
} from '../../entities/note/note-draft.fixture'
import { projectChoicesQueryOptions } from '../../entities/project/project-draft'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { NotePanel } from './note-panel'

vi.mock('./note-locale-bars', () => ({ NoteLocaleBars: () => null }))

const COPY = CMS_NOTE_MESSAGES.panel

afterEach(cleanup)

function renderPanel(row: NoteRow | undefined) {
  if (!row) {
    throw new Error('fixture row missing')
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  queryClient.setQueryData(projectChoicesQueryOptions().queryKey, [])
  queryClient.setQueryData(
    noteDraftQueryOptions(row.key, 'it').queryKey,
    EDITABLE_NOTE,
  )
  render(
    <QueryClientProvider client={queryClient}>
      <NotePanel row={row} onClose={vi.fn()} />
    </QueryClientProvider>,
  )
}

test('a written note shows its address and leads to its editor', () => {
  renderPanel(NOTE_ROWS[0])

  expect(screen.getByText('/note/review-agenti')).toBeDefined()
  expect(
    screen.getByRole('link', { name: COPY.openEditor }).getAttribute('href'),
  ).toBe('/cms/note/note-published')
})

test('a note with no text yet says it is still to write', () => {
  renderPanel(NOTE_ROWS[1])

  expect(screen.getByText(COPY.stillToWrite)).toBeDefined()
  expect(screen.queryByText('/note/review-agenti')).toBeNull()
})
