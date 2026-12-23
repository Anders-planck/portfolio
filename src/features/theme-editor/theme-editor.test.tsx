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

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import {
  type ProjectChoice,
  projectChoicesQueryOptions,
} from '../../entities/project/project-choices-query-options'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { ProjectColorPanel } from './project-color-panel'
import { ThemeEditor } from './theme-editor'

const saveDraft = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => saveDraft }))

afterEach(() => {
  cleanup()
  saveDraft.mockReset()
})
runWithoutWebAnimations()

const THEME = createAppearance().theme
const PROJECTS: ProjectChoice[] = [
  { key: 'madisoft', title: 'Madisoft', colorToken: 'surface', year: 2024 },
  { key: 'sdk', title: '', colorToken: 'blue' },
]

function renderEditor({
  theme = THEME,
  isPublishable = true,
  configure = (queryClient: QueryClient) => {
    queryClient.setQueryData(projectChoicesQueryOptions().queryKey, PROJECTS)
  },
} = {}) {
  const onChange = vi.fn()
  const onPublish = vi.fn(() => Promise.resolve(true))
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  configure(queryClient)
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeEditor
        initialTheme={theme}
        isPublishable={isPublishable}
        onPublish={onPublish}
        onChange={onChange}
      />
    </QueryClientProvider>,
  )
  return { onChange, onPublish }
}

function open(name: RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function press(slider: string, key: string) {
  fireEvent.keyDown(screen.getByRole('slider', { name: slider }), { key })
}

test('the rows say the saved theme without being opened', () => {
  renderEditor()

  expect(screen.getByText('Base 16 px · rapporto 1,25')).toBeDefined()
  expect(screen.getByText(/^Raggi 1× · /)).toBeDefined()
  expect(screen.getByText('Madisoft')).toBeDefined()
  expect(screen.getByText('Progetto senza titolo')).toBeDefined()
})

test('the preview lists the sizes the scale gives', () => {
  renderEditor()

  expect(screen.getByText('Titoli dei capitoli')).toBeDefined()
  expect(screen.getByText('61')).toBeDefined()
})

test('choosing the headings and text font sets both roles', () => {
  const { onChange } = renderEditor()
  open(/^Font/)

  fireEvent.click(screen.getByRole('radio', { name: 'Inter' }))

  expect(onChange).toHaveBeenCalledWith({
    ...THEME,
    fonts: { ...THEME.fonts, heading: 'Inter', body: 'Inter' },
  })
})

test('a saved code font outside the list stays selected', () => {
  renderEditor()
  open(/^Font/)

  expect(
    screen.getByRole('combobox', { name: 'Codice' }).textContent,
  ).toContain('ui-monospace')
})

test('choosing a mode hands over the theme in that mode', () => {
  const { onChange } = renderEditor()
  open(/^Forma e modalità/)

  fireEvent.click(screen.getByRole('radio', { name: 'Scuro' }))

  expect(onChange).toHaveBeenCalledWith({ ...THEME, mode: 'dark' })
})

test('the base slider moves one step and stops at the board’s end', () => {
  const { onChange } = renderEditor()
  open(/^Scala del testo/)

  press('Base', 'ArrowRight')
  expect(onChange).toHaveBeenLastCalledWith({ ...THEME, basePx: 17 })

  press('Base', 'End')
  expect(onChange).toHaveBeenLastCalledWith({ ...THEME, basePx: 20 })
})

test('a saved value beyond the board’s range stays reachable', () => {
  renderEditor({ theme: { ...THEME, basePx: 22 } })
  open(/^Scala del testo/)

  const base = screen.getByRole('slider', { name: 'Base' })
  expect(base.getAttribute('aria-valuenow')).toBe('22')
  expect(base.getAttribute('aria-valuemax')).toBe('22')
})

test('the corners drawn say the radii the multiplier gives the site', () => {
  renderEditor()
  open(/^Forma e modalità/)

  press('Moltiplicatore dei raggi', 'End')

  expect(
    screen.getByRole('img', {
      name: 'Angoli: interno 16px, elemento 24px, contenitore 32px',
    }),
  ).toBeDefined()
})

test('the last style section publishes, and only what is saved', () => {
  const { onPublish } = renderEditor()
  open(/^Forma e modalità/)

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica' }))

  expect(onPublish).toHaveBeenCalled()
  cleanup()
  renderEditor({ isPublishable: false })
  open(/^Forma e modalità/)
  const publish = screen.getByRole('button', { name: 'Pubblica' })
  expect(publish.getAttribute('aria-disabled')).toBe('true')
})

test('choosing a colour saves it in the draft of that project', () => {
  saveDraft.mockResolvedValue(undefined)
  renderEditor()
  open(/Madisoft/)
  const colors = within(screen.getByRole('group', { name: 'Colore' }))

  fireEvent.click(colors.getByRole('button', { name: 'Verde acqua' }))

  expect(saveDraft).toHaveBeenCalledWith({
    edit: {
      collection: 'project',
      key: 'madisoft',
      fields: { colorToken: 'teal' },
    },
  })
})

test('a colour that could not be saved says so', async () => {
  saveDraft.mockRejectedValue(new Error('offline'))
  renderEditor()
  open(/Madisoft/)

  fireEvent.click(screen.getByRole('button', { name: 'Blu' }))

  expect(await screen.findByText('Colore non salvato: riprova.')).toBeDefined()
})

test('with no projects it says so', () => {
  renderEditor({
    configure: (queryClient) => {
      queryClient.setQueryData(projectChoicesQueryOptions().queryKey, [])
    },
  })

  expect(screen.getByText('Nessun progetto.')).toBeDefined()
})

test('a project list that cannot be read says so', async () => {
  renderEditor({
    configure: (queryClient) => {
      queryClient.setDefaultOptions({
        queries: {
          retry: false,
          queryFn: () => Promise.reject(new Error('offline')),
        },
      })
    },
  })

  expect(
    await screen.findByText('Non riesco a leggere i progetti.'),
  ).toBeDefined()
})

test('while the projects are read it says so', () => {
  renderEditor({
    configure: (queryClient) => {
      queryClient.setDefaultOptions({
        queries: { queryFn: () => new Promise(() => undefined) },
      })
    },
  })

  expect(screen.getByText(CMS_THEME_MESSAGES.colorsLoading)).toBeDefined()
})

test.each([
  [true, CMS_THEME_MESSAGES.contrastLow],
  [false, CMS_THEME_MESSAGES.contrastOk],
])('a colour panel says the contrast, low %s', (isLow, lead) => {
  render(
    <ProjectColorPanel
      project={{ key: 'qr', title: 'Ordini da QR', colorToken: 'teal' }}
      index={0}
      isLow={isLow}
      isSaveFailed={false}
      onColor={() => undefined}
      onNext={() => undefined}
      onClose={() => undefined}
    />,
  )

  expect(screen.getByText(lead)).toBeDefined()
})

/** The probes' two computed colours; every other element reads as usual. */
function stubProbes(color: string, backgroundColor: string) {
  const read = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) =>
    element.hasAttribute('data-probe')
      ? ({ color, backgroundColor } as CSSStyleDeclaration)
      : read(element, pseudo),
  )
}

test.each([
  [
    'text under AA on the colour',
    'rgb(200, 200, 200)',
    'rgb(255, 255, 255)',
    CMS_THEME_MESSAGES.contrastLow,
  ],
  [
    'text that keeps AA',
    'rgb(0, 0, 0)',
    'rgb(255, 255, 255)',
    CMS_THEME_MESSAGES.contrastOk,
  ],
])('%s is read from the page', (_case, color, ground, lead) => {
  stubProbes(color, ground)
  renderEditor()
  open(/Madisoft/)

  expect(
    within(screen.getByRole('complementary')).getByText(lead),
  ).toBeDefined()
  vi.restoreAllMocks()
})

test('without a reading nothing is claimed', () => {
  stubProbes('', '')
  renderEditor()
  open(/Madisoft/)

  expect(screen.queryByText(/contrasto/i)).toBeNull()
  vi.restoreAllMocks()
})

test('the last project’s colour has nothing after it', () => {
  renderEditor()
  // The second of the two, which has no title yet.
  open(new RegExp(CMS_THEME_MESSAGES.untitled))

  expect(
    screen.queryByRole('button', { name: CMS_THEME_MESSAGES.nextProject }),
  ).toBeNull()
})
