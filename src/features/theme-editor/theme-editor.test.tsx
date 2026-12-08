// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { APPEARANCE_LIMITS } from '../../entities/appearance/appearance-limits.fixture'
import { projectChoicesQueryOptions } from '../../entities/project/project-choices-query-options'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { ThemeEditor } from './theme-editor'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))

afterEach(cleanup)
runWithoutWebAnimations()

const THEME = createAppearance().theme

function renderEditor() {
  const onChange = vi.fn()
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectChoicesQueryOptions().queryKey, [])
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeEditor
        initialTheme={THEME}
        limits={APPEARANCE_LIMITS}
        onChange={onChange}
      />
    </QueryClientProvider>,
  )
  return onChange
}

test('the editor opens on the saved theme', () => {
  renderEditor()

  expect(screen.getByLabelText<HTMLInputElement>('Titoli').value).toBe(
    'Figtree',
  )
  expect(screen.getByLabelText<HTMLInputElement>('Codice').value).toBe(
    'ui-monospace',
  )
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

test('typing a font hands over the whole theme with only that role changed', () => {
  const onChange = renderEditor()

  fireEvent.change(screen.getByLabelText('Testo'), {
    target: { value: 'Inter' },
  })

  expect(onChange).toHaveBeenCalledWith({
    ...THEME,
    fonts: { ...THEME.fonts, body: 'Inter' },
  })
})

test('the font input keeps what was typed', () => {
  renderEditor()

  fireEvent.change(screen.getByLabelText('Testo'), {
    target: { value: 'Inter' },
  })

  expect(screen.getByLabelText<HTMLInputElement>('Testo').value).toBe('Inter')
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

test('the base slider stops at the limit', () => {
  const onChange = renderEditor()

  fireEvent.keyDown(screen.getByRole('slider', { name: 'Base' }), {
    key: 'End',
  })

  expect(onChange).toHaveBeenCalledWith({
    ...THEME,
    basePx: APPEARANCE_LIMITS.basePx.max,
  })
})
