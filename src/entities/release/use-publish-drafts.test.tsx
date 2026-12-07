// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

import { usePublishDrafts } from './use-publish-drafts'

const publish = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => publish }))

const PUBLISHED = { status: 'published', releaseId: 'r1', findings: [] }
const PAIR = [
  { collection: 'milestone', key: 'madisoft', revision: 4 },
  { collection: 'milestone', key: 'unife', revision: 6 },
] as const

beforeEach(() => {
  publish.mockReset()
  publish.mockResolvedValue(PUBLISHED)
})

function readRequestIds() {
  return (publish.mock.calls as [{ requestId: string }][]).map(
    ([request]) => request.requestId,
  )
}

test('publishes every document in one call', async () => {
  const { result } = renderHook(() => usePublishDrafts(PAIR))

  await act(() => result.current.publishDrafts())

  expect(publish).toHaveBeenCalledTimes(1)
  expect(publish).toHaveBeenCalledWith({
    selection: PAIR,
    note: '',
    requestId: expect.any(String) as string,
  })
  expect(result.current.publishState).toEqual({
    kind: 'answered',
    outcome: PUBLISHED,
  })
})

test('a publish whose answer was lost is retried with the same request id', async () => {
  publish.mockRejectedValueOnce(new Error('network'))
  const { result } = renderHook(() => usePublishDrafts(PAIR))

  await act(() => result.current.publishDrafts())
  expect(result.current.publishState).toEqual({ kind: 'unconfirmed' })
  await act(() => result.current.publishDrafts())

  const [first, second] = readRequestIds()
  expect(second).toBe(first)
})

test('other revisions are a new request', async () => {
  publish.mockRejectedValueOnce(new Error('network'))
  const { result, rerender } = renderHook(
    ({ documents }) => usePublishDrafts(documents),
    { initialProps: { documents: PAIR } },
  )

  await act(() => result.current.publishDrafts())
  rerender({
    documents: [
      { collection: 'milestone', key: 'madisoft', revision: 5 },
      { collection: 'milestone', key: 'unife', revision: 7 },
    ] as unknown as typeof PAIR,
  })
  await act(() => result.current.publishDrafts())

  const [first, second] = readRequestIds()
  expect(second).not.toBe(first)
})
