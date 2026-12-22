// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { useActiveEntry } from './use-active-entry'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('a page too short to scroll keeps the first entry', () => {
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(
    window.innerHeight,
  )
  const { result } = renderHook(() => useActiveEntry(['first', 'last']))

  expect(result.current).toBe('first')
})

test('the end of the scroll, within a pixel, marks the last entry', () => {
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(
    window.innerHeight + 500,
  )
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(499)
  const { result } = renderHook(() => useActiveEntry(['first', 'last']))

  expect(result.current).toBe('last')
})
