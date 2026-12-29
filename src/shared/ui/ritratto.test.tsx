// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'

import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Ritratto } from './ritratto'

const RITRATTO_CSS = readFileSync('src/styles/ritratto.css', 'utf8')

let observerCallbacks: IntersectionObserverCallback[] = []

class StubIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    observerCallbacks.push(callback)
  }
  observe(): void {
    // The tests fire the callback by hand.
  }
  disconnect(): void {
    // Nothing to stop.
  }
}

function tellWhetherInView(isIntersecting: boolean) {
  act(() => {
    for (const callback of observerCallbacks) {
      callback(
        [{ isIntersecting } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      )
    }
  })
}

beforeEach(() => {
  observerCallbacks = []
  vi.stubGlobal('IntersectionObserver', StubIntersectionObserver)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('the portrait is decorative: hidden from readers, never under a pointer', () => {
  const { container } = render(<Ritratto gesture="ciao" heightRem={20} />)
  const frame = container.firstElementChild
  expect(frame?.getAttribute('aria-hidden')).toBe('true')
  expect(frame?.className).toContain('pointer-events-none')
})

test('a gesture draws its strip, sized from the edge up', () => {
  const { container } = render(<Ritratto gesture="indica" heightRem={18.8} />)
  const frame = container.firstElementChild as HTMLElement
  // 18.8rem visible, 6% under the edge: the pose is 20rem high. Its box
  // (`min()` with a page's room) is measured in ritratto.spec.ts: this DOM
  // drops `min()`.
  const strip = frame.firstElementChild as HTMLElement
  expect(strip.className).toContain('ritratto-indica')
  expect(strip.style.height).toBe(`${String(100 / 0.94)}%`)
  expect(RITRATTO_CSS).toContain(
    "background-image: url('/ritratto/a-indica.webp')",
  )
})

test('the gesture plays without script, but out of view it waits, then plays once in steps to its last pose', () => {
  const { container } = render(<Ritratto gesture="scrive" heightRem={20} />)
  const strip = container.firstElementChild?.firstElementChild
  expect(strip?.className).not.toContain('ritratto-waiting')
  tellWhetherInView(false)
  expect(strip?.className).toContain('ritratto-waiting')
  tellWhetherInView(true)
  expect(strip?.className).not.toContain('ritratto-waiting')
  // Five steps over 2501ms, the fourth pose of four held at the end.
  expect(RITRATTO_CSS).toContain('ritratto-scrive 2501ms step-end 500ms 1 both')
  expect(RITRATTO_CSS).toMatch(
    /\.ritratto-scrive \{[^}]*background-position-x: 100%;/,
  )
  expect(RITRATTO_CSS).toContain(
    'ritratto-rise 700ms cubic-bezier(0.24, 1, 0.4, 1) both',
  )
})

test('with reduced motion only the last pose shows, still', () => {
  expect(RITRATTO_CSS).toMatch(
    /@media \(prefers-reduced-motion: reduce\) \{\s*\.ritratto \{\s*animation: none;/,
  )
})

test('a mirrored portrait faces the other way', () => {
  const { container } = render(
    <Ritratto gesture="mappa" heightRem={20} isMirrored />,
  )
  expect(container.firstElementChild?.className).toContain('-scale-x-100')
})
