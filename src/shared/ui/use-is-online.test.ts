// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { useIsOnline } from './use-is-online'

// A shared segment cannot import another's fixture, so it is written here.
function setNetwork(isOnline: boolean) {
  act(() => {
    Object.defineProperty(navigator, 'onLine', {
      value: isOnline,
      configurable: true,
    })
    window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'))
  })
}

afterEach(() => {
  setNetwork(true)
})

test('it follows the browser losing and finding the network', () => {
  const { result } = renderHook(() => useIsOnline())
  expect(result.current).toBe(true)

  setNetwork(false)
  expect(result.current).toBe(false)
  setNetwork(true)
  expect(result.current).toBe(true)
})
