// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import {
  appearanceDraftQueryOptions,
  appearanceLimitsQueryOptions,
  type EditableAppearanceDraft,
} from '../../entities/appearance/appearance-draft'
import { APPEARANCE_LIMITS } from '../../entities/appearance/appearance-limits.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CmsMotionPage } from './cms-motion-page'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))

afterEach(cleanup)
runWithoutWebAnimations()

const SAVED_DRAFT: EditableAppearanceDraft = {
  collection: 'appearance',
  revision: 3,
  savedAt: new Date(2026, 10, 25, 9, 5).getTime(),
  fields: createAppearance(),
  content: {},
}

function renderPage(configure: (queryClient: QueryClient) => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  configure(queryClient)
  render(
    <QueryClientProvider client={queryClient}>
      <CmsMotionPage />
    </QueryClientProvider>,
  )
}

function seedLoaded(queryClient: QueryClient) {
  queryClient.setQueryData(appearanceDraftQueryOptions().queryKey, SAVED_DRAFT)
  queryClient.setQueryData(
    appearanceLimitsQueryOptions().queryKey,
    APPEARANCE_LIMITS,
  )
}

test('Animazioni opens on the saved motion, with when it was saved', () => {
  renderPage(seedLoaded)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Animazioni e cursore' }),
  ).toBeDefined()
  expect(screen.getByText('Salvato · 09:05')).toBeDefined()
  expect(screen.getByRole('slider', { name: 'Tempo' })).toBeDefined()
})

test('while the draft loads the page says so', () => {
  renderPage(() => undefined)

  expect(screen.getByText('Caricamento della bozza…')).toBeDefined()
})

test('a draft that cannot be read shows an error, not the editor', async () => {
  renderPage((queryClient) => {
    queryClient.setDefaultOptions({
      queries: {
        retry: false,
        queryFn: () => Promise.reject(new Error('offline')),
      },
    })
  })

  expect(await screen.findByText('Non riesco a leggere la bozza')).toBeDefined()
  expect(screen.queryByRole('slider', { name: 'Tempo' })).toBeNull()
})
