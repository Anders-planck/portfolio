// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_HOME } from '../../entities/home/home.fixture'
import {
  homeQueryOptions,
  type HomeView,
} from '../../entities/home/home-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { HomePage } from './home-page'

afterEach(cleanup)

/** Renders Home at `path` as the loader leaves it: the query resolved. */
function renderHomeAt(path: string, locale: Locale, home: HomeView) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(homeQueryOptions(locale).queryKey, home)
  return renderAtPath(<HomePage />, path, queryClient)
}

test('Home shows the published chapters, the hero as the page heading', async () => {
  renderHomeAt('/', 'it', READY_HOME)

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Software Engineer.',
    }),
  ).toBeDefined()
  expect(
    screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent),
  ).toEqual([
    'Gli strati.',
    'Ogni lastra è un progetto.',
    'Gli agenti propongono.',
    'Da Ferrara.',
    'Parliamo.',
  ])
  expect(screen.getByText('Software Engineer · Ferrara')).toBeDefined()
})

test('Home reads the locale of its address', async () => {
  renderHomeAt('/en', 'en', { ...READY_HOME, shownLocale: 'en' })

  expect(
    (await screen.findByRole('link', { name: 'Tutti i lavori' })).getAttribute(
      'href',
    ),
  ).toBe('/en/lavori')
})
