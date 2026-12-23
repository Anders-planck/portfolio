// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { GlossaryPanel, type GlossaryPanelProps } from './glossary-panel'
import { GLOSSARY } from './translations.fixture'

afterEach(cleanup)

function renderPanel(overrides: Partial<GlossaryPanelProps> = {}) {
  const props: GlossaryPanelProps = {
    entries: GLOSSARY,
    onSave: vi.fn(() => Promise.resolve({ kind: 'saved' } as const)),
    onRemove: vi.fn(() => Promise.resolve()),
    onClose: vi.fn(),
    ...overrides,
  }
  render(<GlossaryPanel {...props} />)
  return props
}

test('each term shows whether it is kept or renamed in every language', () => {
  renderPanel()

  const list = screen.getByRole('list', { name: 'Glossario del sito' })
  expect(within(list).getByText('Non tradurre')).toBeDefined()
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

test.each([
  ['empty-term', 'Scrivi il termine.'],
  ['too-long', 'Un termine o una traduzione è troppo lungo.'],
  ['limit-reached', 'Hai raggiunto il numero massimo di termini.'],
] as const)('a term refused as %s says why', async (reason, message) => {
  renderPanel({
    onSave: vi.fn(() => Promise.resolve({ kind: 'refused', reason } as const)),
  })

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi al glossario' }))

  expect(await screen.findByText(message)).toBeDefined()
})

test('a saved term empties the field', async () => {
  renderPanel()
  const field = screen.getByLabelText(/Termine/)

  fireEvent.change(field, { target: { value: 'commit' } })
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi al glossario' }))

  expect(await screen.findByText('Termine salvato.')).toBeDefined()
  expect(field.getAttribute('value') ?? '').toBe('')
})

test('an opened entry shows its whole rule', () => {
  renderPanel()
  expect(screen.queryByText(/^Regola per intero/)).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: /^lastra/ }))

  expect(screen.getByText(/^Regola per intero · lastra/)).toBeDefined()
})

test('a half-written term is reported, and found again', () => {
  const onKeepDraft = vi.fn()
  renderPanel({
    keptDraft: { term: 'com', ruleKind: 'keep', en: '', fr: '', de: '' },
    onKeepDraft,
  })
  const term = screen.getByRole<HTMLInputElement>('textbox', {
    name: /Termine/,
  })
  expect(term.value).toBe('com')

  fireEvent.change(term, { target: { value: 'commit' } })

  expect(onKeepDraft).toHaveBeenLastCalledWith(
    expect.objectContaining({ term: 'commit' }),
  )
})
