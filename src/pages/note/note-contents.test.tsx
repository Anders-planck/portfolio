// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { NoteContents } from './note-contents'

afterEach(cleanup)

test('the contents offer the way back and name each section', async () => {
  renderAtPath(
    <NoteContents
      outline={[{ id: 'architettura', label: '1 · Architettura', level: 2 }]}
    />,
    '/de/note/review-agenti',
  )

  const back = await screen.findByRole('link', { name: 'Alle Notizen' })
  expect(back.getAttribute('href')).toBe('/de/note')
  expect(
    screen.getByRole('link', { name: '1 · Architettura' }).getAttribute('href'),
  ).toBe('#architettura')
})

test('a note with no sections has only the way back', async () => {
  renderAtPath(<NoteContents outline={[]} />, '/note/review-agenti')

  expect(await screen.findAllByRole('link')).toHaveLength(1)
  expect(screen.queryByRole('navigation')).toBeNull()
})
