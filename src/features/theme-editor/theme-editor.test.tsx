// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { projectChoicesQueryOptions } from '../../entities/project/project-choices-query-options'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { ThemeEditor } from './theme-editor'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))

afterEach(cleanup)
runWithoutWebAnimations()

const THEME = createAppearance().theme

function renderEditor(theme = THEME) {
  const onChange = vi.fn()
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectChoicesQueryOptions().queryKey, [])
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeEditor initialTheme={theme} onChange={onChange} />
    </QueryClientProvider>,
  )
  return onChange
}

test('the editor opens on the saved theme', () => {
  renderEditor()

  expect(
    screen.getByRole('combobox', { name: 'Titoli e testo' }).textContent,
  ).toContain('Figtree')
  expect(screen.getByText('16px')).toBeDefined()
})

test('the editor shows the theme cards and the project colours', () => {
  renderEditor()

  const titles = screen
    .getAllByRole('heading', { level: 2 })
    .map((heading) => heading.textContent)
  expect(titles).toEqual([
    'Scala del testo',
    'Font',
    'Colori dei progetti',
    'Forma e modalità',
  ])
})

async function choose(name: string, option: string) {
  fireEvent.click(screen.getByRole('combobox', { name }))
  // The open list renders each option twice in happy-dom: any one will do.
  const [first] = await screen.findAllByRole('option', { name: option })
  if (first === undefined) {
    throw new Error(`No option ${option}`)
  }
  fireEvent.click(first)
}

test('choosing the headings and text font sets both roles', async () => {
  const onChange = renderEditor()

  await choose('Titoli e testo', 'Inter')

  expect(onChange).toHaveBeenCalledWith({
    ...THEME,
    fonts: { ...THEME.fonts, heading: 'Inter', body: 'Inter' },
  })
})

test('choosing the code font sets only that role', async () => {
  const onChange = renderEditor()

  await choose('Codice', 'JetBrains Mono')

  expect(onChange).toHaveBeenCalledWith({
    ...THEME,
    fonts: { ...THEME.fonts, code: 'JetBrains Mono' },
  })
})

test('a saved font outside the lists stays selectable', () => {
  renderEditor()

  expect(
    screen.getByRole('combobox', { name: 'Codice' }).textContent,
  ).toContain('ui-monospace')
})

test('choosing a mode hands over the theme in that mode', () => {
  const onChange = renderEditor()

  fireEvent.click(screen.getByRole('radio', { name: 'Scuro' }))

  expect(onChange).toHaveBeenCalledWith({ ...THEME, mode: 'dark' })
})

test('the base slider moves one step with the arrow key', () => {
  const onChange = renderEditor()

  fireEvent.keyDown(screen.getByRole('slider', { name: 'Base' }), {
    key: 'ArrowRight',
  })

  expect(onChange).toHaveBeenCalledWith({ ...THEME, basePx: 17 })
})

test('the base slider stops where the mockup’s does', () => {
  const onChange = renderEditor()

  fireEvent.keyDown(screen.getByRole('slider', { name: 'Base' }), {
    key: 'End',
  })

  expect(onChange).toHaveBeenCalledWith({ ...THEME, basePx: 20 })
})

test('a saved value beyond the mockup’s range stays reachable', () => {
  renderEditor({ ...THEME, basePx: 22 })

  const base = screen.getByRole('slider', { name: 'Base' })
  expect(base.getAttribute('aria-valuenow')).toBe('22')
  expect(base.getAttribute('aria-valuemax')).toBe('22')
})

test('the radius help says the radii the multiplier gives the site', () => {
  renderEditor()

  expect(
    screen.getByText('inner 8px · element 12px · container 16px'),
  ).toBeDefined()

  fireEvent.keyDown(
    screen.getByRole('slider', { name: 'Moltiplicatore dei raggi' }),
    { key: 'End' },
  )

  expect(
    screen.getByText('inner 16px · element 24px · container 32px'),
  ).toBeDefined()
})
