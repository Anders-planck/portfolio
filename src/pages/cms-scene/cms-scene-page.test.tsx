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
import { homePageDraftQueryOptions } from '../../entities/page/page-draft'
import { projectChoicesQueryOptions } from '../../entities/project/project-choices-query-options'
import { homeSceneDraftQueryOptions } from '../../entities/scene/scene-draft'
import {
  PAGE_CONTENT,
  PAGE_FIELDS,
} from '../../features/page-editor/page-editor.fixture'
import {
  PROJECTS,
  SCENE_CONTENT,
  SCENE_FIELDS,
} from '../../features/scene-editor/scene-editor.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CmsScenePage } from './cms-scene-page'

const saveDraft = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => saveDraft }))

afterEach(cleanup)
runWithoutWebAnimations()

function renderPage(seed: (queryClient: QueryClient) => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  seed(queryClient)
  render(
    <QueryClientProvider client={queryClient}>
      <CmsScenePage />
    </QueryClientProvider>,
  )
}

/** The drafts, the projects and the limits, as the server sends them. */
function seedScene(queryClient: QueryClient) {
  queryClient.setQueryData(homeSceneDraftQueryOptions('it').queryKey, {
    collection: 'scene',
    revision: 5,
    savedAt: new Date(2026, 10, 25, 8, 15).getTime(),
    fields: SCENE_FIELDS,
    content: SCENE_CONTENT,
  })
  queryClient.setQueryData(homePageDraftQueryOptions('it').queryKey, {
    collection: 'page',
    revision: 2,
    savedAt: 1,
    fields: PAGE_FIELDS,
    content: PAGE_CONTENT,
  })
  queryClient.setQueryData(projectChoicesQueryOptions().queryKey, PROJECTS)
  queryClient.setQueryData(
    homeEditorLimitsQueryOptions().queryKey,
    HOME_EDITOR_LIMITS,
  )
}

test('Scena 3D opens on the saved scene, its chapters named by the page chapters', () => {
  renderPage(seedScene)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Scena 3D' }),
  ).toBeDefined()
  expect(screen.getByText('Salvato · 08:15')).toBeDefined()
  fireEvent.click(
    screen.getByRole('button', { name: /Movimento per capitolo/ }),
  )
  const panel = within(screen.getByRole('complementary'))
  expect(panel.getByRole('radio', { name: 'Come uso l’AI' })).toBeDefined()
  // A chapter with no eyebrow in the locale goes by its number, not its key.
  expect(panel.getByRole('radio', { name: /^Cap\. \d\d$/ })).toBeDefined()
  expect(panel.queryByRole('radio', { name: 'contatti' })).toBeNull()
})

test('while the drafts load the page says so', () => {
  renderPage(() => undefined)

  expect(screen.getByText('Caricamento della bozza…')).toBeDefined()
})

test('a label over the limit is not saved, and the header says so', () => {
  renderPage(seedScene)
  fireEvent.click(screen.getByRole('button', { name: /Backend/ }))

  fireEvent.change(
    within(screen.getByRole('complementary')).getByLabelText(
      'Etichetta (disciplina)',
    ),
    { target: { value: 'Backend distribuito e cloud' } },
  )

  expect(
    screen.getByText('Non salvato: correggi il campo segnato'),
  ).toBeDefined()
  expect(screen.queryByText('Salvato · 08:15')).toBeNull()
  // What is saved can still be published (ScenaLimite).
  expect(
    screen
      .getAllByRole('button', { name: 'Pubblica' })[0]
      ?.getAttribute('aria-disabled'),
  ).not.toBe('true')
})

test('a year out of range is not saved, and what is saved can still be published', () => {
  renderPage(seedScene)
  fireEvent.click(screen.getByRole('button', { name: /Backend/ }))
  const year = within(screen.getByRole('complementary')).getByLabelText('Anno')

  fireEvent.change(year, { target: { value: '2031x' } })
  fireEvent.blur(year)

  expect(
    screen.getAllByText('Scrivi un anno da 1990 a 2099.'),
  ).not.toHaveLength(0)
  expect(
    screen.getByText('Non salvato: correggi il campo segnato'),
  ).toBeDefined()
  // One rule for every field error (ScenaLimite, ProgettoCampo, NotaBloccata).
  for (const name of ['Pubblica', 'Anteprima']) {
    expect(
      screen.getAllByRole('button', { name })[0]?.getAttribute('aria-disabled'),
    ).not.toBe('true')
  }
})

/** The scene in Italian and in English, so the page can switch. */
function seedTwoLanguages(queryClient: QueryClient) {
  seedScene(queryClient)
  queryClient.setQueryData(homeSceneDraftQueryOptions('en').queryKey, {
    collection: 'scene',
    revision: 5,
    savedAt: 1,
    fields: SCENE_FIELDS,
    content: SCENE_CONTENT,
  })
  queryClient.setQueryData(homePageDraftQueryOptions('en').queryKey, {
    collection: 'page',
    revision: 2,
    savedAt: 1,
    fields: PAGE_FIELDS,
    content: PAGE_CONTENT,
  })
}

/** Opens the second face, Backend, and finds one of its fields. */
function openBackend(field: string) {
  fireEvent.click(screen.getByRole('button', { name: /Backend/ }))
  return within(screen.getByRole('complementary')).getByLabelText(field)
}

test('a label held back is still there, marked, after a trip to another language', () => {
  renderPage(seedTwoLanguages)
  fireEvent.change(openBackend('Etichetta (disciplina)'), {
    target: { value: 'Backend distribuito e cloud' },
  })

  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  expect(
    screen.queryByText('Non salvato: correggi il campo segnato'),
  ).toBeNull()
  fireEvent.click(screen.getByRole('radio', { name: 'IT' }))

  const field = openBackend('Etichetta (disciplina)')
  expect((field as HTMLInputElement).value).toBe('Backend distribuito e cloud')
  expect(field.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText('27 di 24 caratteri: accorcia di 3.')).toBeDefined()
  expect(
    screen.getByText('Non salvato: correggi il campo segnato'),
  ).toBeDefined()
})

test('a year out of range is the same in every language, until corrected', () => {
  renderPage(seedTwoLanguages)
  const year = openBackend('Anno')
  fireEvent.change(year, { target: { value: '2150' } })
  fireEvent.blur(year)
  const expectHeldYear = () => {
    const shown = openBackend('Anno') as HTMLInputElement
    expect(shown.value).toBe('2150')
    expect(
      screen.getAllByText('Scrivi un anno da 1990 a 2099.'),
    ).not.toHaveLength(0)
    expect(
      screen.getByText('Non salvato: correggi il campo segnato'),
    ).toBeDefined()
  }

  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  expectHeldYear()
  fireEvent.click(screen.getByRole('radio', { name: 'IT' }))
  expectHeldYear()
})

test('a year out of range is invalid and described by the range', () => {
  renderPage(seedTwoLanguages)
  const year = openBackend('Anno')
  fireEvent.change(year, { target: { value: '2150' } })
  fireEvent.blur(year)

  // Astryx writes its own aria-valuemin/max: the range is heard only here.
  const field = within(screen.getByRole('complementary')).getByRole(
    'spinbutton',
    { name: 'Anno' },
  )
  expect(field.getAttribute('aria-invalid')).toBe('true')
  const describedBy = field.getAttribute('aria-describedby')?.split(' ') ?? []
  const message = within(screen.getByRole('complementary')).getByText(
    'Scrivi un anno da 1990 a 2099.',
  )
  expect(message.id).not.toBe('')
  expect(describedBy).toContain(message.id)
})

test('the up arrow past the last year marks the field and saves nothing', async () => {
  renderPage((queryClient) => {
    seedScene(queryClient)
    queryClient.setQueryData(homeSceneDraftQueryOptions('it').queryKey, {
      collection: 'scene',
      revision: 5,
      savedAt: 1,
      fields: {
        ...SCENE_FIELDS,
        faces: SCENE_FIELDS.faces.map((face) => ({ ...face, year: 2099 })),
      },
      content: SCENE_CONTENT,
    })
  })
  const year = openBackend('Anno') as HTMLInputElement

  fireEvent.keyDown(year, { key: 'ArrowUp' })

  expect(year.value).toBe('2100')
  expect(
    screen.getAllByText('Scrivi un anno da 1990 a 2099.'),
  ).not.toHaveLength(0)
  await new Promise((resolve) => setTimeout(resolve, 1000))
  expect(saveDraft).not.toHaveBeenCalled()
})
