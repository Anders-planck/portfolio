// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { PUBLISHED_PROFILE } from '../../entities/profile/profile.fixture'
import {
  profileQueryOptions,
  type PublishedProfile,
} from '../../entities/profile/profile-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { NoteEnding } from './note-ending'

afterEach(cleanup)

function renderEndingAt(path: string, locale: Locale, contactLabel: string) {
  const queryClient = new QueryClient()
  const profile: PublishedProfile = {
    ...PUBLISHED_PROFILE,
    locale,
    content: PUBLISHED_PROFILE.content && {
      ...PUBLISHED_PROFILE.content,
      contactLabel,
    },
  }
  queryClient.setQueryData(profileQueryOptions(locale).queryKey, profile)
  return renderAtPath(<NoteEnding />, path, queryClient)
}

const ENDINGS = [
  [
    '',
    'it',
    'Scrivimi',
    'Tu come lo fai?',
    'Se lavori in un altro modo, raccontamelo.',
    'Altre note',
  ],
  [
    '/en',
    'en',
    'Get in touch',
    'How do you do it?',
    'If you work another way, tell me about it.',
    'More notes',
  ],
  [
    '/fr',
    'fr',
    'Écrivez-moi',
    'Et vous, comment faites-vous\u00a0?',
    'Si vous travaillez autrement, racontez-le-moi.',
    'Autres notes',
  ],
  [
    '/de',
    'de',
    'Schreib mir',
    'Wie machst du das?',
    'Wenn du anders arbeitest, erzähl mir davon.',
    'Weitere Notizen',
  ],
] as const

for (const [prefix, locale, write, title, line, more] of ENDINGS) {
  test(`${locale}: the note ends asking how the reader does it, with a way to write and more notes`, async () => {
    renderEndingAt(`${prefix}/note/review-agenti`, locale, write)

    // As written: the French title keeps its U+00A0 before the question mark.
    expect(
      await screen.findByText(title, { normalizer: (text) => text }),
    ).toBeDefined()
    expect(screen.getByText(line)).toBeDefined()
    expect(
      screen
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [write, 'mailto:anders@example.com'],
      [more, `${prefix}/note`],
    ])
  })
}

test('without a published Profile the ending keeps only the way to more notes', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(profileQueryOptions('it').queryKey, null)
  renderAtPath(<NoteEnding />, '/note/review-agenti', queryClient)

  expect(await screen.findByText('Tu come lo fai?')).toBeDefined()
  expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
    'Altre note',
  ])
})
