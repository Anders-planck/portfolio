// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import type { AiSuggestion } from './ai-assist-types'
import { attempt, Proposal, RejectForm, toCostLabel } from './ai-proposal-parts'

afterEach(cleanup)

const SUGGESTION: AiSuggestion = {
  id: 's1' as Id<'aiSuggestions'>,
  target: {
    kind: 'field',
    collection: 'project',
    key: 'expo',
    field: 'subtitle',
    locale: 'it',
  },
  mode: 'rewrite',
  status: 'ready',
  before: 'Prima',
  after: 'Dopo',
  rationale: 'Più chiara.',
  model: 'claude-sonnet-5-5',
  estimatedCostUsd: 0.01,
  createdAt: 1,
}

test('a cost is shown in dollars with the fractions a run costs', () => {
  expect(toCostLabel(0.0123)).toContain('0,0123')
  expect(toCostLabel(10)).toContain('10')
})

test('a proposal shows the old text, the new one and why', () => {
  render(<Proposal suggestion={SUGGESTION} />)

  expect(screen.getByText('Prima')).toBeDefined()
  expect(screen.getByText('Dopo')).toBeDefined()
  expect(screen.getByText('Perché: Più chiara.')).toBeDefined()
})

test('a text that was empty shows a dash and no reason shows none', () => {
  render(<Proposal suggestion={{ ...SUGGESTION, before: '', rationale: '' }} />)

  expect(screen.getByText('—')).toBeDefined()
  expect(screen.queryByText(/Perché:/)).toBeNull()
})

test('a rejection cannot be confirmed without a reason, and keeping goes back', async () => {
  const onConfirm = vi.fn(() => Promise.resolve())
  const onKeep = vi.fn()
  render(<RejectForm onConfirm={onConfirm} onKeep={onKeep} />)
  const confirm = screen.getByRole('button', { name: 'Conferma il rifiuto' })

  fireEvent.click(confirm)
  expect(onConfirm).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Perché la rifiuti?'), {
    target: { value: '  Troppo lungo ' },
  })
  fireEvent.click(confirm)
  await waitFor(() => {
    expect(onConfirm).toHaveBeenCalledWith('  Troppo lungo ')
  })
  fireEvent.click(screen.getByRole('button', { name: 'Tienila' }))
  expect(onKeep).toHaveBeenCalled()
})

test('a command that throws becomes a notice instead of an unhandled rejection', async () => {
  const onNotice = vi.fn()

  await attempt(onNotice, () => Promise.reject(new Error('network')))

  expect(onNotice).toHaveBeenCalledWith(expect.stringContaining('riprova'))
})
