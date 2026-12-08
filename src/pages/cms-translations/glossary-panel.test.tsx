// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { GlossaryPanel, type GlossaryPanelProps } from './glossary-panel'
import { GLOSSARY } from './translations.fixture'

afterEach(cleanup)

function renderPanel(overrides: Partial<GlossaryPanelProps> = {}) {
  const props: GlossaryPanelProps = {
    entries: GLOSSARY,
    onSave: vi.fn(() => Promise.resolve({ kind: 'saved' } as const)),
    onRemove: vi.fn(() => Promise.resolve()),
    ...overrides,
  }
  render(<GlossaryPanel {...props} />)
  return props
}

test('each term shows whether it is kept or renamed in every language', () => {
  renderPanel()

  expect(screen.getByText('non tradurre')).toBeDefined()
  expect(screen.getByText('EN slab · FR plaque · DE Platte')).toBeDefined()
})

test('a kept term is added with just its name', async () => {
  const props = renderPanel()

  fireEvent.change(screen.getByLabelText(/Termine/), {
    target: { value: 'commit' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi al glossario' }))

  expect(await screen.findByText('Termine salvato.')).toBeDefined()
  expect(props.onSave).toHaveBeenCalledWith({
    term: 'commit',
    rule: { kind: 'keep' },
  })
})

test('a refused term says why', async () => {
  renderPanel({
    onSave: vi.fn(() =>
      Promise.resolve({ kind: 'refused', reason: 'reserved-term' } as const),
    ),
  })

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi al glossario' }))

  expect(
    await screen.findByText('Questo testo non può stare nel glossario.'),
  ).toBeDefined()
})

test('a term is removed by name', () => {
  const props = renderPanel()

  fireEvent.click(screen.getByRole('button', { name: 'Rimuovi diff' }))

  expect(props.onRemove).toHaveBeenCalledWith('diff')
})

test('an empty glossary says so', () => {
  renderPanel({ entries: [] })

  expect(screen.getByText('Nessun termine nel glossario.')).toBeDefined()
})
