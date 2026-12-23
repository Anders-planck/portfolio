// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { NoteOutlineList } from './note-outline-list'

const COPY = CMS_MESSAGES.notes.editor

afterEach(cleanup)

test('the sections are listed numbered, in order', () => {
  render(
    <NoteOutlineList
      outline={[
        { id: 'metodo', label: 'Il metodo', level: 2 },
        { id: 'limiti', label: 'I limiti', level: 2 },
      ]}
    />,
  )

  expect(
    screen.getByRole('list', { name: COPY.structureSection }),
  ).toBeDefined()
  expect(
    screen.getAllByRole('listitem').map((item) => item.textContent),
  ).toEqual(['1Il metodo', '2I limiti'])
})

test('a note with no sections says so', () => {
  render(<NoteOutlineList outline={[]} />)

  expect(screen.getByText(COPY.structureEmpty)).toBeDefined()
  expect(screen.queryByRole('list')).toBeNull()
})
