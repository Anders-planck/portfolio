// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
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
