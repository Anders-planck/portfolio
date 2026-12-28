// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import { homeEditorLimitsQueryOptions } from '../../entities/home/home-query-options'
import {
  type EditablePageDraft,
  homePageDraftQueryOptions,
} from '../../entities/page/page-draft'
import { PUBLISHED_PROFILE } from '../../entities/profile/profile.fixture'
import type { EditableProfileDraft } from '../../entities/profile/profile-draft'
import { profileDraftQueryOptions } from '../../entities/profile/profile-draft'
import {
  PAGE_CONTENT,
  PAGE_FIELDS,
} from '../../features/page-editor/page-editor.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CMS_UI_MESSAGES } from '../../shared/ui/cms/cms-ui-messages'
import { CmsPagesPage } from './cms-pages-page'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))

afterEach(cleanup)
runWithoutWebAnimations()

const SAVED_DRAFT: EditablePageDraft = {
  collection: 'page',
  revision: 2,
  savedAt: new Date(2026, 10, 25, 11, 30).getTime(),
  fields: PAGE_FIELDS,
  content: PAGE_CONTENT,
}

function renderPage(seed: (queryClient: QueryClient) => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  seed(queryClient)
  render(
    <QueryClientProvider client={queryClient}>
      <CmsPagesPage />
    </QueryClientProvider>,
  )
}

const PAGE_CONTENT_HERO = { titleLine1: 'Sviluppo', titleLine2: 'con cura' }

test('Pagine e capitoli opens on Home’s saved chapters, with when they were saved', () => {
  renderPage((queryClient) => {
    queryClient.setQueryData(
      homePageDraftQueryOptions('it').queryKey,
      SAVED_DRAFT,
    )
    queryClient.setQueryData(
      homeEditorLimitsQueryOptions().queryKey,
      HOME_EDITOR_LIMITS,
    )
    queryClient.setQueryData(profileDraftQueryOptions('it').queryKey, {
      collection: 'profile',
      revision: 1,
      savedAt: SAVED_DRAFT.savedAt,
      fields: PUBLISHED_PROFILE.fields,
      content: {
        ...PAGE_CONTENT_HERO,
      } as EditableProfileDraft['content'],
    })
  })

  expect(
    screen.getByRole('heading', { level: 1, name: 'Pagine e capitoli' }),
  ).toBeDefined()
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByText('Salvato · 11:30')).toBeDefined()
})

test('while the draft loads the page says so', () => {
  renderPage(() => undefined)

  expect(screen.getByRole('status').textContent).toBe(CMS_UI_MESSAGES.loading)
})

/** Home's chapters in Italian and in English, so the page can switch. */
function seedTwoLanguages(queryClient: QueryClient) {
  for (const locale of ['it', 'en'] as const) {
    queryClient.setQueryData(
      homePageDraftQueryOptions(locale).queryKey,
      SAVED_DRAFT,
    )
    queryClient.setQueryData(profileDraftQueryOptions(locale).queryKey, {
      collection: 'profile',
      revision: 1,
      savedAt: SAVED_DRAFT.savedAt,
      fields: PUBLISHED_PROFILE.fields,
      content: { ...PAGE_CONTENT_HERO } as EditableProfileDraft['content'],
    })
  }
  queryClient.setQueryData(
    homeEditorLimitsQueryOptions().queryKey,
    HOME_EDITOR_LIMITS,
  )
}

/** Opens «Come uso l’AI» and finds its index name. */
function openIndexName() {
  const rows = screen.getByRole('list', { name: 'Capitoli della home' })
  fireEvent.click(within(rows).getByRole('button', { name: /Come uso/ }))
  return within(screen.getByRole('complementary')).getByLabelText(
    'Nome nell’indice',
  )
}

const UNSAVED = 'Non salvato: correggi il campo segnato'

test('an index name past the limit holds back only itself: publishing, preview and languages go on', () => {
  renderPage(seedTwoLanguages)

  fireEvent.change(openIndexName(), {
    target: { value: 'Lavori scelti, dal 2019 a oggi' },
  })

  expect(screen.getByText(UNSAVED)).toBeDefined()
  for (const name of ['Pubblica', 'Anteprima']) {
    expect(
      screen.getAllByRole('button', { name })[0]?.getAttribute('aria-disabled'),
    ).not.toBe('true')
  }
  expect(
    screen.getByRole('radio', { name: 'EN' }).getAttribute('aria-disabled'),
  ).not.toBe('true')
})

test('an index name held back is still there, marked, after a trip to another language', () => {
  renderPage(seedTwoLanguages)
  fireEvent.change(openIndexName(), {
    target: { value: 'Lavori scelti, dal 2019 a oggi' },
  })

  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  expect(screen.queryByText(UNSAVED)).toBeNull()
  fireEvent.click(screen.getByRole('radio', { name: 'IT' }))

  const field = openIndexName()
  expect((field as HTMLInputElement).value).toBe(
    'Lavori scelti, dal 2019 a oggi',
  )
  expect(field.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText('30 di 24 caratteri: accorcia di 6.')).toBeDefined()
  expect(screen.getByText(UNSAVED)).toBeDefined()
})

test('an invitation address refused stays, marked, in its own language only', () => {
  renderPage(seedTwoLanguages)
  const openAddress = () => {
    const rows = screen.getByRole('list', { name: 'Capitoli della home' })
    fireEvent.click(within(rows).getByRole('button', { name: /Hero/ }))
    return within(screen.getByRole('complementary')).getByLabelText('Indirizzo')
  }
  fireEvent.change(openAddress(), { target: { value: '//altro.sito' } })

  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  expect(screen.queryByText(UNSAVED)).toBeNull()
  fireEvent.click(screen.getByRole('radio', { name: 'IT' }))

  const field = openAddress()
  expect((field as HTMLInputElement).value).toBe('//altro.sito')
  expect(field.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText(UNSAVED)).toBeDefined()
})
