// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { revealLines } from './reveal-lines'

class StubIntersectionObserver {
  observe(): void {
    // Nothing scrolls in these tests.
  }
  disconnect(): void {
    // Nothing to stop.
  }
}

/** A heading of two words, each laid out on its own line. */
function renderHeading(): HTMLElement {
  const heading = document.createElement('h1')
  heading.textContent = 'Software Engineer.'
  document.body.append(heading)
  const tops = [10, 58]
  let call = 0
  vi.spyOn(Range.prototype, 'getClientRects').mockImplementation(() => {
    const top = tops[call % tops.length] ?? 0
    call += 1
    return [new DOMRect(0, top, 80, 40)] as unknown as DOMRectList
  })
  return heading
}

/** The delay of every animation started, in order. */
function stubAnimate(): number[] {
  const delays: number[] = []
  Element.prototype.animate = vi.fn(
    (_keyframes: Keyframe[], options?: KeyframeAnimationOptions) => {
      delays.push(typeof options?.delay === 'number' ? options.delay : 0)
      return {} as Animation
    },
  )
  return delays
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', StubIntersectionObserver)
  Element.prototype.getAnimations = () => []
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 10, 300, 100),
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

test('each line of a heading on screen rises one line delay after the one before', () => {
  const delays = stubAnimate()
  const heading = renderHeading()
  revealLines(heading, { lineDelayMs: 70 })
  expect(heading.children).toHaveLength(2)
  expect(delays).toEqual([0, 70])
})

test('a longer line delay moves the lines further apart', () => {
  const delays = stubAnimate()
  revealLines(renderHeading(), { lineDelayMs: 200 })
  expect(delays).toEqual([0, 200])
})

test('the cleanup puts the heading back as one piece of text', () => {
  stubAnimate()
  const heading = renderHeading()
  const stop = revealLines(heading, { lineDelayMs: 70 })
  stop()
  expect(heading.childNodes).toHaveLength(1)
  expect(heading.textContent).toBe('Software Engineer.')
})

test('a heading made of more than text is left alone', () => {
  const delays = stubAnimate()
  const heading = document.createElement('h2')
  heading.innerHTML = 'one <em>two</em>'
  revealLines(heading, { lineDelayMs: 70 })
  expect(delays).toEqual([])
  expect(heading.querySelector('em')).not.toBeNull()
})
