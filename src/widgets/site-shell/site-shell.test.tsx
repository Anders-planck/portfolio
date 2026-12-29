// @vitest-environment happy-dom
import { InfoTip } from '@astryxdesign/core/InfoTip'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { profileQueryOptions } from '../../entities/profile/profile-query-options'
import { astryxCatalogQueryOptions } from '../../shared/i18n/astryx-catalog-query-options'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { SiteShell } from './site-shell'

// The published params come live from Convex; the defaults are enough here.
vi.mock('../../entities/appearance/use-appearance', () => ({
  useAppearance: () => ({ appearance: createAppearance(), css: undefined }),
}))

afterEach(cleanup)

/** Renders the shell at `/<locale>`, its Astryx catalog loaded, with no profile. */
async function renderShellAt(locale: 'en' | 'fr', page: ReactNode) {
  const queryClient = new QueryClient()
  await queryClient.query(astryxCatalogQueryOptions(locale))
  queryClient.setQueryData(profileQueryOptions(locale).queryKey, null)
  renderAtPath(
    <QueryClientProvider client={queryClient}>
      <SiteShell>{page}</SiteShell>
    </QueryClientProvider>,
    `/${locale}`,
  )
}

test('every page sits between the one header and the footer', async () => {
  await renderShellAt('en', <h1>Page</h1>)
  const main = await screen.findByRole('main')
  expect(main.textContent).toContain('Page')
  expect(screen.getByRole('banner').textContent).toContain('anders/planck')
  expect(screen.getByRole('contentinfo').textContent).toContain('Work')
})

test('an Astryx message its French catalog lacks comes out in French', async () => {
  await renderShellAt('fr', <InfoTip content="Aide" />)
  expect(
    await screen.findByRole('button', { name: 'Plus d’informations' }),
  ).toBeDefined()
})
