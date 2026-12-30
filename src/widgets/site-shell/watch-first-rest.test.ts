// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { watchFirstRest } from './watch-first-rest'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function startWatching() {
  const events: string[] = []
  const stop = watchFirstRest({
    onRest: () => events.push('rest'),
    onReturn: () => events.push('return'),
  })
  return { events, stop }
}

test('any move starts the minute again', () => {
  const { events, stop } = startWatching()
  vi.advanceTimersByTime(59_000)
  window.dispatchEvent(new Event('scroll'))
  vi.advanceTimersByTime(59_000)
  expect(events).toEqual([])
  vi.advanceTimersByTime(1000)
  expect(events).toEqual(['rest'])
  stop()
})

test('a page out of view does not rest until it is seen again', () => {
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  const { events, stop } = startWatching()
  vi.advanceTimersByTime(120_000)
  expect(events).toEqual([])
  hidden.mockReturnValue(false)
  document.dispatchEvent(new Event('visibilitychange'))
  vi.advanceTimersByTime(60_000)
  expect(events).toEqual(['rest'])
  stop()
})

test('a minute without a network does not count as the rest of the visit', () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  const { events, stop } = startWatching()
  vi.advanceTimersByTime(60_000)
  expect(events).toEqual([])
  online.mockReturnValue(true)
  window.dispatchEvent(new Event('pointermove'))
  vi.advanceTimersByTime(60_000)
  expect(events).toEqual(['rest'])
  stop()
})

test('a reader who leaves while the page rests returns when they are back', () => {
  const { events, stop } = startWatching()
  vi.advanceTimersByTime(60_000)
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  document.dispatchEvent(new Event('visibilitychange'))
  expect(events).toEqual(['rest'])
  hidden.mockReturnValue(false)
  document.dispatchEvent(new Event('visibilitychange'))
  expect(events).toEqual(['rest', 'return'])
  stop()
})

test('once stopped it says nothing', () => {
  const { events, stop } = startWatching()
  stop()
  vi.advanceTimersByTime(120_000)
  expect(events).toEqual([])
})
