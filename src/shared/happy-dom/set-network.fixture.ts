import { act } from '@testing-library/react'

/** The browser losing or finding the network, as it tells the page. */
export function setNetwork(isOnline: boolean) {
  act(() => {
    Object.defineProperty(navigator, 'onLine', {
      value: isOnline,
      configurable: true,
    })
    window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'))
  })
}
