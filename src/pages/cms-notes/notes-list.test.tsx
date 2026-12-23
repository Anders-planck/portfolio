// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { NOTE_ROWS } from '../../entities/note/note-draft.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { NotesList } from './notes-list'

afterEach(cleanup)

test('a row shows title, topic and minutes, languages and status', async () => {
  const onOpen = vi.fn()
  renderAtPath(
    <NotesList rows={NOTE_ROWS} openKey={null} onOpen={onOpen} />,
    '/cms/note',
  )

  expect(await screen.findByText('AI · 7 min')).toBeDefined()
  expect(screen.getByText('IT · EN')).toBeDefined()
  expect(screen.getByText('Pubblicata')).toBeDefined()
  expect(screen.getByText('Mobile')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: /Nota senza titolo/ }))
  expect(onOpen).toHaveBeenCalledWith('note-draft')
})

test('a scheduled publish keeps its time on the row', async () => {
  renderAtPath(
    <NotesList
      rows={NOTE_ROWS.slice(0, 1).map((row) => ({
        ...row,
        publication: {
          kind: 'scheduled' as const,
          scheduledAt: new Date(2026, 11, 2, 9, 0).getTime(),
        },
      }))}
      openKey={null}
      onOpen={vi.fn()}
    />,
    '/cms/note',
  )

  expect(
    await screen.findByText(/Programmata · 2 dic 2026, 09:00/),
  ).toBeDefined()
})
