// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import type { AiSuggestion } from './ai-assist-types'
import { Proposal } from './ai-proposal'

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

test('a proposal shows the new text and why, never the old one struck', () => {
  render(<Proposal suggestion={SUGGESTION} />)

  expect(screen.queryByText('Prima')).toBeNull()
  expect(screen.queryByText('Testo attuale')).toBeNull()
  expect(screen.getByText('Dopo')).toBeDefined()
  expect(screen.getByText('Perché.')).toBeDefined()
  expect(screen.getByText('Più chiara.', { exact: false })).toBeDefined()
})

test('no reason shows none', () => {
  render(<Proposal suggestion={{ ...SUGGESTION, rationale: '' }} />)

  expect(screen.queryByText('Perché.')).toBeNull()
})
