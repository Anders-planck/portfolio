// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { useChapterNavigation } from './use-chapter-navigation'

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn().mockResolvedValue(undefined),
}))
vi.mock('../../features/motion/use-motion-settings', () => ({
  useMotionSettings: () => ({ mode: 'full' }),
}))

const IDS = ['apertura', 'scorrimento', 'puntatore', 'chiusura']

beforeEach(() => {
  // A page much taller than the window, scrolled near the top.
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    value: 5000,
    configurable: true,
  })
  for (const id of IDS) {
    const section = document.createElement('section')
    section.id = id
    section.scrollIntoView = vi.fn()
    document.body.append(section)
  }
})
afterEach(() => {
  document.body.replaceChildren()
})

test('a second click goes on from the chapter asked for, even when the scroll ended before the active chapter caught up', () => {
  const { result } = renderHook(() => useChapterNavigation(IDS, 0))

  act(() => {
    expect(result.current.goToAdjacentChapter(1)).toBe(1)
  })
  // The smooth scroll ends; the observer has not yet made chapter 1 active.
  act(() => {
    window.dispatchEvent(new Event('scrollend'))
  })

  expect(result.current.goToAdjacentChapter(1)).toBe(2)
})

test('once the active chapter has caught up, the next step is from it', () => {
  const { result, rerender } = renderHook(
    ({ active }) => useChapterNavigation(IDS, active),
    { initialProps: { active: 0 } },
  )

  act(() => {
    result.current.goToAdjacentChapter(1)
  })
  act(() => {
    window.dispatchEvent(new Event('scrollend'))
  })
  rerender({ active: 1 })

  expect(result.current.goToAdjacentChapter(-1)).toBe(0)
})

test('a scroll that ended at the foot of the page drops the request', () => {
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    value: window.innerHeight,
    configurable: true,
  })
  const { result } = renderHook(() => useChapterNavigation(IDS, 2))

  act(() => {
    result.current.goToAdjacentChapter(1)
  })
  act(() => {
    window.dispatchEvent(new Event('scrollend'))
  })

  // The last chapter never became active: back goes from the active one.
  expect(result.current.goToAdjacentChapter(-1)).toBe(1)
})

test('where the Stage says where a chapter is read, the scroll goes there', () => {
  const scrollTo = vi
    .spyOn(window, 'scrollTo')
    .mockImplementation(() => undefined)
  const { result } = renderHook(() =>
    useChapterNavigation(IDS, 0, (chapterIndex) => chapterIndex * 900 + 450),
  )

  act(() => {
    result.current.goToChapter(2)
  })

  expect(scrollTo).toHaveBeenCalledWith({ top: 2250, behavior: 'smooth' })
  scrollTo.mockRestore()
})

test('a request that produced no scroll does not close the next one', () => {
  const { result, rerender } = renderHook(
    ({ active }) => useChapterNavigation(IDS, active),
    { initialProps: { active: 1 } },
  )
  // Already on chapter 1: no scroll, so no scrollend for this request.
  act(() => {
    result.current.goToChapter(1)
  })

  act(() => {
    expect(result.current.goToAdjacentChapter(1)).toBe(2)
  })
  // The next chapter's scroll is under way: the active chapter passes 1.
  rerender({ active: 1 })

  expect(result.current.goToAdjacentChapter(1)).toBe(3)
})

/** How many scrollend listeners `run` adds still answer a scrollend after it. */
function countScrollendListeners(run: () => void) {
  let answered = 0
  const addEventListener = window.addEventListener.bind(window)
  const add = vi.spyOn(window, 'addEventListener')
  add.mockImplementation((type, listener, options) => {
    const counted =
      type === 'scrollend' && typeof listener === 'function'
        ? (event: Event) => {
            answered += 1
            listener(event)
          }
        : listener
    addEventListener(type, counted, options)
  })
  run()
  add.mockRestore()
  window.dispatchEvent(new Event('scrollend'))
  return answered
}

test("a new request takes the last one's scrollend listener away, and leaving takes its own", () => {
  const { result, unmount } = renderHook(() => useChapterNavigation(IDS, 1))

  expect(
    countScrollendListeners(() => {
      act(() => {
        result.current.goToChapter(1)
        result.current.goToChapter(2)
      })
    }),
  ).toBe(1)
  expect(
    countScrollendListeners(() => {
      act(() => {
        result.current.goToChapter(3)
      })
      unmount()
    }),
  ).toBe(0)
})

test('once the reader scrolls, a later change of the page height no longer moves the page', () => {
  let onResize: () => void = () => undefined
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        onResize = callback
      }
      observe() {
        return undefined
      }
      disconnect() {
        onResize = () => undefined
      }
    },
  )
  const scrollTo = vi
    .spyOn(window, 'scrollTo')
    .mockImplementation(() => undefined)
  const { result } = renderHook(() =>
    useChapterNavigation(IDS, 0, (chapterIndex) => chapterIndex * 900 + 450),
  )
  act(() => {
    result.current.goToChapter(1)
  })

  // No scrollend yet (or ever, where a browser has none): the reader scrolls.
  window.dispatchEvent(new WheelEvent('wheel'))
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    value: 4000,
    configurable: true,
  })
  onResize()

  expect(scrollTo).toHaveBeenCalledTimes(1)
  scrollTo.mockRestore()
  vi.unstubAllGlobals()
})
