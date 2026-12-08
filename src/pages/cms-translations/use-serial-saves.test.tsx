// @vitest-environment happy-dom
import { renderHook } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

import { useSerialSaves } from './use-serial-saves'

const SAVED_AT = 1

test('a second save waits for the first and sends the revision it answered', async () => {
  const { result } = renderHook(() => useSerialSaves(4))
  const revisions: number[] = []
  const save = vi.fn((revision: number) => {
    revisions.push(revision)
    return Promise.resolve({
      kind: 'saved',
      savedAt: SAVED_AT,
      revision: revision + 1,
    } as const)
  })

  await Promise.all([result.current(save), result.current(save)])

  expect(revisions).toEqual([4, 5])
})

test('a refused save does not stop the next one', async () => {
  const { result } = renderHook(() => useSerialSaves(2))
  const failing = result.current(() => Promise.reject(new Error('offline')))
  await expect(failing).rejects.toThrow('offline')

  const next = await result.current(() =>
    Promise.resolve({ kind: 'stale' } as const),
  )

  expect(next.kind).toBe('stale')
})
