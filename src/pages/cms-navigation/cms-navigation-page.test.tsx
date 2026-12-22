// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  SITE_SETTINGS_CONTENT,
  SITE_SETTINGS_FIELDS,
  SITE_SETTINGS_LIMITS,
} from '../../entities/site-settings/site-settings.fixture'
import {
  type EditableSiteSettingsDraft,
  siteSettingsDraftQueryOptions,
  siteSettingsLimitsQueryOptions,
} from '../../entities/site-settings/site-settings-draft'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CmsNavigationPage } from './cms-navigation-page'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))
vi.mock('../../features/ai-assist/ai-assist', () => ({ AiAssist: () => null }))

afterEach(cleanup)
runWithoutWebAnimations()

const SAVED_DRAFT: EditableSiteSettingsDraft = {
  collection: 'siteSettings',
  revision: 3,
  savedAt: new Date(2026, 10, 25, 9, 5).getTime(),
  fields: SITE_SETTINGS_FIELDS,
  content: SITE_SETTINGS_CONTENT,
}

function renderPage(configure: (queryClient: QueryClient) => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  configure(queryClient)
  render(
    <QueryClientProvider client={queryClient}>
      <CmsNavigationPage />
    </QueryClientProvider>,
  )
}

function seedLoaded(queryClient: QueryClient) {
  queryClient.setQueryData(
    siteSettingsDraftQueryOptions('it').queryKey,
    SAVED_DRAFT,
  )
  queryClient.setQueryData(
    siteSettingsLimitsQueryOptions().queryKey,
    SITE_SETTINGS_LIMITS,
  )
}

test('Navigazione opens on the saved settings, with when they were saved', () => {
  renderPage(seedLoaded)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Navigazione e SEO' }),
  ).toBeDefined()
  expect(screen.getByText('Salvato · 09:05')).toBeDefined()
  expect(screen.getByRole('button', { name: 'EN' })).toBeDefined()
})

test('the header offers the language of the SEO texts', () => {
  renderPage(seedLoaded)

  expect(screen.getByRole('radio', { name: 'EN' })).toBeDefined()
})

test('choosing another language asks for the draft of that language', () => {
  renderPage((queryClient) => {
    seedLoaded(queryClient)
    queryClient.setQueryData(siteSettingsDraftQueryOptions('en').queryKey, {
      ...SAVED_DRAFT,
      content: {
        seo: {
          ...SITE_SETTINGS_CONTENT.seo,
          home: { title: 'Welcome', description: '', ogMediaId: null },
        },
      },
    })
  })

  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))

  expect(screen.getByText('Welcome')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'SEO · Home' }))
  expect(screen.getByLabelText<HTMLInputElement>('Titolo · Home').value).toBe(
    'Welcome',
  )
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
  expect(screen.queryByRole('button', { name: 'SEO · Home' })).toBeNull()
})
