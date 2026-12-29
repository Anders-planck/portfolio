// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { NOTE_PAGE } from '../../entities/note/note.fixture'
import {
  type NotePage as PublishedNote,
  publishedNoteQueryOptions,
} from '../../entities/note/note-query-options'
import { DEFAULT_MOTION_KNOBS } from '../../features/motion/motion-knobs'
import { MotionSettingsContext } from '../../features/motion/motion-provider'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { NotePage } from './note-page'

afterEach(cleanup)

function renderNoteAt(path: string, note: PublishedNote | null) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(
    publishedNoteQueryOptions(NOTE_PAGE.slug).queryKey,
    note,
  )
  return renderAtPath(<NotePage slug={NOTE_PAGE.slug} />, path, queryClient)
}

test('Nota shows the note with its Outline, progress and next note', async () => {
  renderNoteAt('/note/review-agenti', NOTE_PAGE)

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Cosa cerco nel codice di un agente',
    }),
  ).toBeDefined()
  expect(
    screen.getByRole('navigation', { name: 'In questa nota' }),
  ).toBeDefined()
  expect(
    screen.getByRole('progressbar', { name: 'Avanzamento della lettura' }),
  ).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'Regole nel lint' }).getAttribute('href'),
  ).toBe('/note/regole-nel-lint')
  expect(screen.queryByText(/non è ancora tradotta/)).toBeNull()
})

test('the note ends with the question to the reader, before the next note', async () => {
  renderNoteAt('/note/review-agenti', NOTE_PAGE)

  const ending = await screen.findByText('Tu come lo fai?')
  const next = screen.getByRole('link', { name: 'Regole nel lint' })
  expect(
    ending.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
})

test('an untranslated locale shows the Italian note with the notice', async () => {
  renderNoteAt('/en/note/review-agenti', NOTE_PAGE)

  expect(
    await screen.findByText(
      'This page is not translated yet: you are reading it in Italian.',
    ),
  ).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'All notes' }).getAttribute('href'),
  ).toBe('/en/note')
})

test('a note unpublished while open shows the not-found message', async () => {
  renderNoteAt('/note/review-agenti', null)

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Questa pagina non esiste, o non più.',
    }),
  ).toBeDefined()
})

test('the reading bar is not drawn when the CMS switches it off', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(
    publishedNoteQueryOptions(NOTE_PAGE.slug).queryKey,
    NOTE_PAGE,
  )
  renderAtPath(
    <MotionSettingsContext
      value={{
        mode: 'animated',
        pointer: 'fine',
        knobs: { ...DEFAULT_MOTION_KNOBS, isReadingBarOn: false },
      }}
    >
      <NotePage slug={NOTE_PAGE.slug} />
    </MotionSettingsContext>,
    '/note/review-agenti',
    queryClient,
  )

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Cosa cerco nel codice di un agente',
    }),
  ).toBeDefined()
  expect(screen.queryByRole('progressbar')).toBeNull()
})
