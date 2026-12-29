// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { NOTE_PAGE, toPlainRuns } from '../../entities/note/note.fixture'
import {
  type NotePage as PublishedNote,
  publishedNoteQueryOptions,
} from '../../entities/note/note-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { NotePage } from './note-page'

afterEach(cleanup)

const [ITALIAN] = NOTE_PAGE.translations

function toTranslation(
  locale: Locale,
  title: string,
  overrides: Partial<PublishedNote['translations'][number]> = {},
): PublishedNote['translations'][number] {
  if (ITALIAN === undefined) {
    throw new Error('The fixture has an Italian translation')
  }
  return {
    ...ITALIAN,
    locale,
    title: toPlainRuns(title),
    ...overrides,
  }
}

/** C-D17: the Italian summary and the English body left empty. */
const FOUR_LANGUAGES: PublishedNote = {
  ...NOTE_PAGE,
  translations: [
    toTranslation('it', 'Titolo italiano', { summary: [] }),
    toTranslation('en', 'English title', {
      blocks: [],
      outline: [],
      readingMinutes: 0,
    }),
    toTranslation('fr', 'Titre français'),
    toTranslation('de', 'Deutscher Titel'),
  ],
}

function renderNoteAt(path: string, note: PublishedNote) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(
    publishedNoteQueryOptions(NOTE_PAGE.slug).queryKey,
    note,
  )
  return renderAtPath(<NotePage slug={NOTE_PAGE.slug} />, path, queryClient)
}

/** The language codes «Disponibile anche in» links to. */
function listOtherLanguages() {
  return screen
    .getAllByRole('link')
    .filter((link) =>
      /^\/(en\/|fr\/|de\/)?note\//.test(link.getAttribute('href') ?? ''),
    )
    .filter((link) => link.textContent.length <= 3)
    .map((link) => link.textContent)
}

test('the Italian page read in Italian names no other language and lists the others', async () => {
  renderNoteAt('/note/review-agenti', FOUR_LANGUAGES)

  await screen.findByRole('heading', { level: 1, name: 'Titolo italiano' })
  expect.soft(screen.queryByText(/la leggi in English/)).toBeNull()
  expect.soft(listOtherLanguages().sort()).toEqual(['DE', 'EN', 'FR'])
})

test('the English page with the Italian body names Italian, in English, and lists the others', async () => {
  renderNoteAt('/en/note/review-agenti', FOUR_LANGUAGES)

  await screen.findByRole('heading', { level: 1, name: 'English title' })
  expect
    .soft(screen.queryByText(/you are reading it in/)?.textContent)
    .toBe('This page is not translated yet: you are reading it in Italian.')
  expect.soft(listOtherLanguages().sort()).toEqual(['DE', 'FR', 'IT'])
})

test('a French page showing the English title marks it as English', async () => {
  renderNoteAt('/fr/note/review-agenti', {
    ...NOTE_PAGE,
    translations: [
      toTranslation('it', 'Titolo italiano'),
      toTranslation('en', 'English title'),
    ],
  })

  const heading = await screen.findByRole('heading', {
    level: 1,
    name: 'English title',
  })
  expect(heading.closest('[lang]')?.getAttribute('lang')).toBe('en')
})

test('an English page with the Italian body marks the body and its outline as Italian, not the title', async () => {
  renderNoteAt('/en/note/review-agenti', {
    ...NOTE_PAGE,
    translations: [
      toTranslation('it', 'Titolo italiano'),
      toTranslation('en', 'English title', { blocks: [], outline: [] }),
    ],
  })

  const heading = await screen.findByRole('heading', {
    level: 1,
    name: 'English title',
  })
  const toLanguage = (element: Element | null) =>
    element?.closest('[lang]')?.getAttribute('lang')
  expect.soft(heading.getAttribute('lang')).toBeNull()
  expect.soft(toLanguage(screen.getByText('Una modifica piccola.'))).toBe('it')
  expect
    .soft(
      toLanguage(screen.getByRole('link', { name: 'Errori di architettura' })),
    )
    .toBe('it')
  expect
    .soft(toLanguage(screen.getByRole('navigation', { name: 'In this note' })))
    .not.toBe('it')
  expect
    .soft(toLanguage(screen.getByRole('link', { name: 'All notes' })))
    .not.toBe('it')
})

test('the other languages follow the language menu, whatever order the database keeps', async () => {
  renderNoteAt('/en/note/review-agenti', {
    ...NOTE_PAGE,
    translations: [
      toTranslation('de', 'Deutscher Titel'),
      toTranslation('en', 'English title'),
      toTranslation('fr', 'Titre français'),
      toTranslation('it', 'Titolo italiano'),
    ],
  })

  await screen.findByRole('heading', { level: 1, name: 'English title' })
  expect(listOtherLanguages()).toEqual(['IT', 'FR', 'DE'])
})
