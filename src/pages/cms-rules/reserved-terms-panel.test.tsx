// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  ReservedTermsPanel,
  type ReservedTermsPanelProps,
} from './reserved-terms-panel'

afterEach(cleanup)

// A synthetic term: real reserved terms never appear in the repo.
const TERM = 'Quuxbrand'

function renderPanel(overrides: Partial<ReservedTermsPanelProps> = {}) {
  const props: ReservedTermsPanelProps = {
    reservedTermCount: 3,
    onAddTerm: vi.fn(() => Promise.resolve({ kind: 'added' } as const)),
    onRemoveTerm: vi.fn(() => Promise.resolve({ kind: 'removed' } as const)),
    ...overrides,
  }
  render(<ReservedTermsPanel {...props} />)
  return props
}

function typeTerm(term: string) {
  fireEvent.change(screen.getByLabelText(/Termine/), {
    target: { value: term },
  })
}

test('stored terms are masked chips and a count, never text', () => {
  renderPanel()

  expect(screen.getAllByText('••••')).toHaveLength(3)
  expect(screen.getByText('3 salvati')).toBeDefined()
})

test('one stored term reads in the singular', () => {
  render(
    <ReservedTermsPanel
      reservedTermCount={1}
      onAddTerm={vi.fn()}
      onRemoveTerm={vi.fn()}
    />,
  )

  expect(screen.getByText('1 salvato')).toBeDefined()
})

test('a term is typed in a password field and the field empties once added', async () => {
  const props = renderPanel()
  const field = screen.getByLabelText(/Termine/)

  expect(field.getAttribute('type')).toBe('password')
  typeTerm(TERM)
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi' }))

  expect(await screen.findByText('Termine aggiunto.')).toBeDefined()
  expect(props.onAddTerm).toHaveBeenCalledWith(TERM)
  await waitFor(() => {
    expect(field.getAttribute('value') ?? '').toBe('')
  })
})

test('removing a term that is not stored says so', async () => {
  renderPanel({
    onRemoveTerm: vi.fn(() => Promise.resolve({ kind: 'not-found' } as const)),
  })

  typeTerm(TERM)
  fireEvent.click(screen.getByRole('button', { name: 'Rimuovi' }))

  expect(
    await screen.findByText('Nessun termine salvato è scritto così.'),
  ).toBeDefined()
})

test('a refused term says why', async () => {
  renderPanel({
    onAddTerm: vi.fn(() =>
      Promise.resolve({ kind: 'refused', reason: 'too-short' } as const),
    ),
  })

  typeTerm('x')
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi' }))

  expect(
    await screen.findByText(
      'Un termine di un solo carattere comparirebbe ovunque.',
    ),
  ).toBeDefined()
})

test('a lost save says so and keeps the term to retry', async () => {
  renderPanel({ onAddTerm: vi.fn(() => Promise.reject(new Error('offline'))) })

  typeTerm(TERM)
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi' }))

  expect(await screen.findByText('Non salvato: riprova.')).toBeDefined()
  expect(screen.getByLabelText(/Termine/).getAttribute('value')).toBe(TERM)
})
