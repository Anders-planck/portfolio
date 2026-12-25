// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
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

const mutate = vi.fn()
vi.mock('convex/react', () => ({ useMutation: () => mutate }))
vi.mock('../../features/ai-assist/ai-assist', () => ({ AiAssist: () => null }))

afterEach(() => {
  cleanup()
  mutate.mockReset()
})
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

  expect(screen.getByText(/^Welcome ·/)).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: /^Home/ }))
  expect(screen.getByLabelText<HTMLInputElement>('Titolo').value).toBe(
    'Welcome',
  )
})

const LONG_LABEL = 'Percorso: esperienze, formazione e lingue parlate'

function writeLongLabel() {
  renderPage((queryClient) => {
    seedLoaded(queryClient)
    queryClient.setQueryData(
      siteSettingsDraftQueryOptions('en').queryKey,
      SAVED_DRAFT,
    )
  })
  fireEvent.change(screen.getByLabelText('Nome nel menu · Percorso'), {
    target: { value: LONG_LABEL },
  })
}

test('a menu word past 40 is not saved: the header says so, Pubblica stays', () => {
  writeLongLabel()

  expect(
    screen.getByText('Non salvato: correggi il campo segnato'),
  ).toBeDefined()
  expect(screen.getByText('49 di 40 caratteri: accorcia di 9.')).toBeDefined()
  const [publish] = screen.getAllByRole('button', { name: 'Pubblica' })
  expect(publish?.hasAttribute('disabled')).toBe(false)
  expect(
    screen.getByRole('radio', { name: 'EN' }).hasAttribute('disabled'),
  ).toBe(false)
})

test('a menu word held back is still there after a trip to another language', () => {
  writeLongLabel()

  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  expect(
    screen.getByLabelText<HTMLInputElement>('Nome nel menu · Percorso').value,
  ).toBe('Path')
  fireEvent.click(screen.getByRole('radio', { name: 'IT' }))

  expect(
    screen.getByLabelText<HTMLInputElement>('Nome nel menu · Percorso').value,
  ).toBe(LONG_LABEL)
  expect(screen.getByText('49 di 40 caratteri: accorcia di 9.')).toBeDefined()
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
  expect(screen.queryByRole('button', { name: /^Home/ })).toBeNull()
})

function openPublishingPanel() {
  renderPage(seedLoaded)
  fireEvent.click(screen.getByRole('button', { name: /^.?.?Indicizzazione/ }))
  const panel = screen.getByRole('complementary')
  const [header] = screen
    .getAllByRole('button', { name: 'Pubblica' })
    .filter((button) => !panel.contains(button))
  if (header === undefined) {
    throw new Error('no publish button in the header')
  }
  return {
    panel: within(panel).getByRole('button', { name: 'Pubblica' }),
    header,
  }
}

test('the header’s button and the panel’s make one release between them', async () => {
  mutate.mockReturnValue(new Promise(() => undefined))
  const buttons = openPublishingPanel()

  await act(() => {
    fireEvent.click(buttons.header)
    fireEvent.click(buttons.panel)
    return Promise.resolve()
  })

  expect(mutate).toHaveBeenCalledTimes(1)
})

test('the panel stays open when the publish did not succeed', async () => {
  mutate.mockResolvedValue({ status: 'stale' })
  const buttons = openPublishingPanel()

  await act(() => {
    fireEvent.click(buttons.panel)
    return Promise.resolve()
  })

  expect(screen.getByRole('complementary')).toBeDefined()
  expect(screen.getAllByRole('status').length).toBeGreaterThan(0)
})
