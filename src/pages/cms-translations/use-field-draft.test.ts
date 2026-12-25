// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { useFieldDraft, useSaveOnLeave } from './use-field-draft'

afterEach(cleanup)

function open() {
  return renderHook(({ saved }) => useFieldDraft(saved), {
    initialProps: { saved: 'old' },
  })
}

test('a text changed elsewhere replaces an untouched draft', () => {
  const { result, rerender } = open()

  rerender({ saved: 'newer' })

  expect(result.current.draft).toBe('newer')
  expect(result.current.isHeld).toBe(false)
})

test('typing over a change made elsewhere holds the typed text', () => {
  const { result, rerender } = open()
  act(() => {
    result.current.type('mine')
  })

  rerender({ saved: 'newer' })

  expect(result.current.draft).toBe('mine')
  expect(result.current.isHeld).toBe(true)
  expect(result.current.unsent.current).toBeNull()
})

test('typing on while our own save comes back holds nothing', () => {
  const { result, rerender } = open()
  act(() => {
    result.current.type('mine')
    result.current.send('mine')
    result.current.type('mine, and more')
  })

  rerender({ saved: 'mine' })

  expect(result.current.draft).toBe('mine, and more')
  expect(result.current.isHeld).toBe(false)
})

test('an earlier save of ours coming back late keeps the newer text', () => {
  const { result, rerender } = open()
  act(() => {
    result.current.send('applied')
    result.current.type('applied!')
    result.current.send('applied!')
  })

  rerender({ saved: 'applied' })
  rerender({ saved: 'applied!' })

  expect(result.current.draft).toBe('applied!')
  expect(result.current.isHeld).toBe(false)
})

test('what is unsent is saved when the field goes away', () => {
  const save = vi.fn(() => Promise.resolve(true))
  const { unmount } = renderHook(() => {
    useSaveOnLeave({ current: 'typed' }, save)
  })

  unmount()

  expect(save).toHaveBeenCalledWith('typed')
})
