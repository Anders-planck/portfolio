// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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

const { createPreviewToken } = vi.hoisted(() => ({
  createPreviewToken: vi.fn(),
}))
vi.mock('convex/react', () => ({ useMutation: () => createPreviewToken }))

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

test('“Prova sul sito” offers a signed preview of the draft’s motion', async () => {
  createPreviewToken.mockResolvedValue({ token: 'signed.token', expiresAt: 0 })
  renderPage(seedLoaded)

  fireEvent.click(screen.getByRole('button', { name: 'Prova sul sito' }))

  const link = await screen.findByRole('link', { name: /anteprima/i })
  expect(link.getAttribute('href')).toBe('/anteprima?token=signed.token')
  expect(createPreviewToken).toHaveBeenCalledWith({
    collection: 'appearance',
    key: 'site',
    locale: 'it',
  })
})

function writeLongNoteWord() {
  renderPage(seedLoaded)
  fireEvent.click(screen.getByRole('button', { name: /^Cursore/ }))
  fireEvent.change(
    screen.getByRole('textbox', { name: 'Scritta su Righe delle note' }),
    { target: { value: 'Leggi la nota intera' } },
  )
}

test('a cursor word past 16: the header says it is not saved, Pubblica stays', () => {
  writeLongNoteWord()

  expect(
    screen.getByText('Non salvato: correggi il campo segnato'),
  ).toBeDefined()
  expect(screen.getByText('20 di 16 caratteri: accorcia di 4.')).toBeDefined()
  const [publish] = screen.getAllByRole('button', { name: 'Pubblica' })
  expect(publish?.hasAttribute('disabled')).toBe(false)
  expect(
    screen
      .getByRole('button', { name: 'Prova sul sito' })
      .hasAttribute('disabled'),
  ).toBe(false)
})

test('a cursor word held back is still there when its panel opens again', () => {
  writeLongNoteWord()

  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  fireEvent.click(screen.getByRole('button', { name: /^Cursore/ }))

  expect(
    screen.getByRole<HTMLInputElement>('textbox', {
      name: 'Scritta su Righe delle note',
    }).value,
  ).toBe('Leggi la nota intera')
  expect(screen.getByText('20 di 16 caratteri: accorcia di 4.')).toBeDefined()
})
