import { QueryClient } from '@tanstack/react-query'
import { isNotFound, isRedirect } from '@tanstack/react-router'
import { expect, test } from 'vitest'

import { NOTE_PAGE } from '../../entities/note/note.fixture'
import {
  type NotePage,
  publishedNoteQueryOptions,
} from '../../entities/note/note-query-options'
import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
  siteSettingsQueryOptions,
} from '../../entities/site-settings/site-settings-query-options'
import { loadNotePage } from './load-note-page'

function toQueryClientWith(
  note: NotePage | null,
  settings: SiteSettings = DEFAULT_SITE_SETTINGS,
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  queryClient.setQueryData(
    publishedNoteQueryOptions(NOTE_PAGE.slug).queryKey,
    note,
  )
  for (const locale of ['it', 'en', 'de'] as const) {
    queryClient.setQueryData(
      siteSettingsQueryOptions(locale).queryKey,
      settings,
    )
  }
  return queryClient
}

test('the head copy is the note’s title and summary in the reader’s fallback', async () => {
  await expect(
    loadNotePage(toQueryClientWith(NOTE_PAGE), NOTE_PAGE.slug, 'de'),
  ).resolves.toEqual({
    title: 'Cosa cerco nel codice di un agente · Anders Planck',
    description: 'Errori tipici e come li intercetto.',
    subject: 'Cosa cerco nel codice di un agente',
    key: NOTE_PAGE.slug,
  })
})

const SLUGS: SiteSettings = {
  ...DEFAULT_SITE_SETTINGS,
  slugs: [
    {
      kind: 'note',
      key: NOTE_PAGE.slug,
      locale: 'en',
      slug: 'what-i-look-for',
    },
  ],
}

test('the slug the owner gave the note in a language names it there', async () => {
  const copy = await loadNotePage(
    toQueryClientWith(NOTE_PAGE, SLUGS),
    'what-i-look-for',
    'en',
  )
  expect(copy.key).toBe(NOTE_PAGE.slug)
})

test('the note’s own slug moves to the one it has in the language', async () => {
  const outcome = await loadNotePage(
    toQueryClientWith(NOTE_PAGE, SLUGS),
    NOTE_PAGE.slug,
    'en',
    '?a=1',
  ).catch((error: unknown) => error)

  expect(isRedirect(outcome)).toBe(true)
  expect(isRedirect(outcome) && outcome.options.href).toBe(
    '/en/note/what-i-look-for?a=1',
  )
  expect(isRedirect(outcome) && outcome.status).toBe(301)
})

test('a slug no published note has is the 404 page', async () => {
  const outcome = await loadNotePage(
    toQueryClientWith(null),
    NOTE_PAGE.slug,
    'it',
  ).catch((error: unknown) => error)

  expect(isNotFound(outcome)).toBe(true)
})
