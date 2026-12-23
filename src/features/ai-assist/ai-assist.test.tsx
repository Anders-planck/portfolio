// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { ConvexError } from 'convex/values'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { RefusalBoundary } from '../../shared/convex/refusal-boundary.fixture'
import { AiAssist } from './ai-assist'
import type { AiStatus } from './ai-assist-types'

const mocks = vi.hoisted(() => ({
  start: vi.fn<(request: unknown) => Promise<unknown>>(),
  status: undefined as AiStatus | undefined,
}))

vi.mock('convex/react', async () => {
  const { getFunctionName } = await import('convex/server')
  return {
    useMutation: (reference: Parameters<typeof getFunctionName>[0]) =>
      getFunctionName(reference) === 'ai:start' ? mocks.start : vi.fn(),
  }
})

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  // The suggestions query carries the target; the status query does not.
  useQuery: (options: { queryKey: readonly unknown[] }) => {
    const args = options.queryKey[2]
    const isSuggestions =
      typeof args === 'object' && args !== null && 'target' in args
    return isSuggestions
      ? { data: [], isError: false }
      : { data: mocks.status, isError: false }
  },
}))

const TARGET = {
  kind: 'field',
  collection: 'project',
  key: 'expo',
  field: 'subtitle',
  locale: 'it',
} as const

beforeEach(() => {
  mocks.start.mockReset()
  mocks.status = {
    isConfigured: true,
    budgetUsd: 10,
    spentUsd: 0,
    pendingCount: 0,
    requestCount: 0,
  }
})
afterEach(cleanup)

function renderAssist(isQuiet = false) {
  render(
    <RefusalBoundary>
      <AiAssist
        target={TARGET}
        modes={['rewrite']}
        currentText="Testo"
        onApply={vi.fn()}
        isQuiet={isQuiet}
      />
    </RefusalBoundary>,
  )
}

test('a request goes to the backend for this target and mode', async () => {
  mocks.start.mockResolvedValue({ kind: 'started', suggestionId: 's1' })
  renderAssist()

  fireEvent.click(screen.getByRole('button', { name: 'Riscrivi' }))

  await waitFor(() => {
    expect(mocks.start).toHaveBeenCalledWith({
      target: TARGET,
      mode: 'rewrite',
    })
  })
})

test('a refusal of the backend goes to the route’s boundary, not to the panel', async () => {
  mocks.start.mockRejectedValue(new ConvexError({ kind: 'not-owner' }))
  renderAssist()

  fireEvent.click(screen.getByRole('button', { name: 'Riscrivi' }))

  expect(await screen.findByText('refused: not-owner')).toBeDefined()
})

test('a call that fails for another reason is worded by the panel', async () => {
  mocks.start.mockRejectedValue(new Error('network'))
  renderAssist()

  fireEvent.click(screen.getByRole('button', { name: 'Riscrivi' }))

  expect(await screen.findByText(/Non sono riuscito/)).toBeDefined()
})

test('a quiet assistant draws nothing while nothing has been asked', () => {
  renderAssist(true)

  expect(screen.queryByText('Assistente AI')).toBeNull()
})
