// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_PERCORSO } from '../../entities/percorso/percorso.fixture'
import {
  percorsoQueryOptions,
  type PercorsoView,
} from '../../entities/percorso/percorso-query-options'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { PercorsoPage } from './percorso-page'

afterEach(cleanup)

test('Percorso shows the published title as the page heading', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(percorsoQueryOptions('it').queryKey, READY_PERCORSO)
  renderAtPath(<PercorsoPage />, '/percorso', queryClient)

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Da Ferrara, un passo alla volta.',
    }),
  ).toBeDefined()
})

test('Percorso reads the locale of its address', async () => {
  const queryClient = new QueryClient()
  const percorso: PercorsoView = { ...READY_PERCORSO, shownLocale: 'en' }
  queryClient.setQueryData(percorsoQueryOptions('en').queryKey, percorso)
  renderAtPath(<PercorsoPage />, '/en/percorso', queryClient)

  expect(
    (await screen.findByRole('link', { name: 'See the work →' })).getAttribute(
      'href',
    ),
  ).toBe('/en/lavori')
})
