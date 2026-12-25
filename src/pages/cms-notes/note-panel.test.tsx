// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  type EditableNote,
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

function renderPanel(
  row: NoteRow | undefined,
  linkedProjectKeys = EDITABLE_NOTE.fields.linkedProjectKeys,
  onRemove = vi.fn(),
) {
  if (!row) {
    throw new Error('fixture row missing')
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  queryClient.setQueryData(projectChoicesQueryOptions().queryKey, [])
  const note: EditableNote = {
    ...EDITABLE_NOTE,
    fields: { ...EDITABLE_NOTE.fields, linkedProjectKeys },
  }
  queryClient.setQueryData(noteDraftQueryOptions(row.key, 'it').queryKey, note)
  render(
    <QueryClientProvider client={queryClient}>
      <NotePanel row={row} onClose={vi.fn()} onRemove={onRemove} />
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

test('the address may wrap after its slash, never inside a word', () => {
  renderPanel(NOTE_ROWS[0])

  const address = screen.getByText('/note/review-agenti')
  expect(address.innerHTML).toBe('/note/<wbr>review-agenti')
  expect(address.className).not.toContain('break-all')
})

test('Elimina asks to delete the note', () => {
  const onRemove = vi.fn()
  renderPanel(NOTE_ROWS[0], undefined, onRemove)

  fireEvent.click(
    screen.getByRole('button', { name: COPY.removeFor('Pubblicata da tempo') }),
  )

  expect(onRemove).toHaveBeenCalled()
})

test('a note with no text yet says it is still to write', () => {
  renderPanel(NOTE_ROWS[1])

  expect(screen.getByText(COPY.stillToWrite)).toBeDefined()
  expect(screen.queryByText('/note/review-agenti')).toBeNull()
})

test('a linked project that is gone shows its key, not an empty line', () => {
  const [row] = NOTE_ROWS
  renderPanel(row, ['rimosso'])

  expect(screen.getByText('rimosso')).toBeDefined()
})
