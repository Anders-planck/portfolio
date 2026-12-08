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
import type { AiCommands, AiSuggestion } from './ai-assist-types'
import { AiSuggestionView } from './ai-suggestion-view'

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
  status: 'running',
  before: 'Prima',
  after: 'Dopo parz',
  rationale: '',
  model: 'claude-sonnet-5-5',
  estimatedCostUsd: 0,
  createdAt: 1,
}

function renderView(suggestion: AiSuggestion, commands: Partial<AiCommands>) {
  const onNotice = vi.fn()
  render(
    <AiSuggestionView
      suggestion={suggestion}
      currentText="Prima"
      commands={commands as AiCommands}
      onApply={vi.fn()}
      onNotice={onNotice}
      onDecided={vi.fn()}
    />,
  )
  return onNotice
}

test('a run that goes shows what is written so far and can be cancelled', async () => {
  const cancel = vi.fn(() =>
    Promise.resolve({ kind: 'done', status: 'cancelled' } as const),
  )
  renderView(SUGGESTION, { cancel })

  expect(screen.getByText('Dopo parz')).toBeDefined()
  expect(screen.getByText('Sto scrivendo la proposta…')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))

  await waitFor(() => {
    expect(cancel).toHaveBeenCalledWith(SUGGESTION.id)
  })
})

test('a refused retry says why', async () => {
  const retry = vi.fn(() =>
    Promise.resolve({ kind: 'refused', reason: 'budget-exceeded' } as const),
  )
  const onNotice = renderView(
    { ...SUGGESTION, status: 'cancelled', after: '' },
    { retry },
  )

  fireEvent.click(screen.getByRole('button', { name: 'Riprova' }))

  await waitFor(() => {
    expect(onNotice).toHaveBeenCalledWith(expect.stringContaining('budget'))
  })
})
