// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CmsRulesPage } from './cms-rules-page'
import { RULES_OVERVIEW } from './rules.fixture'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))

afterEach(cleanup)

function renderPage(seed: (queryClient: QueryClient) => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  seed(queryClient)
  render(
    <QueryClientProvider client={queryClient}>
      <CmsRulesPage />
    </QueryClientProvider>,
  )
}

const OVERVIEW_QUERY_KEY = convexQueryOptions(
  api.rules.getRulesOverview,
  {},
).queryKey

test('the overview read from Convex is shown', () => {
  renderPage((queryClient) => {
    queryClient.setQueryData(OVERVIEW_QUERY_KEY, RULES_OVERVIEW)
  })

  expect(screen.getByText('Termini salvati: 3')).toBeDefined()
})

test('while the overview loads the screen says so', () => {
  renderPage(() => undefined)

  expect(screen.getByRole('status').textContent).toBe(
    'Caricamento delle regole…',
  )
})
