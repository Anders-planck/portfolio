// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { stubReaderSettings } from './motion.fixture'
import { MotionProvider } from './motion-provider'
import { useStagger } from './use-stagger'

const published = vi.hoisted(() => ({ staggeredLists: true }))

vi.mock('../../entities/appearance/use-appearance', () => ({
  useAppearance: () => {
    const base = createAppearance()
    return {
      appearance: createAppearance({
        motion: {
          entries: {
            ...base.motion.entries,
            staggeredLists: published.staggeredLists,
          },
        },
      }),
      css: undefined,
    }
  },
}))

class StubIntersectionObserver {
  observe(): void {
    // Nothing scrolls in these tests.
  }
  disconnect(): void {
    // Nothing to stop.
  }
}

function List() {
  const staggerRef = useStagger<HTMLUListElement>()
  return (
    <ul ref={staggerRef}>
      <li>uno</li>
    </ul>
  )
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', StubIntersectionObserver)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, window.innerHeight + 100, 80, 40),
  )
  stubReaderSettings({ isReducedMotion: false, hasFinePointer: true })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  published.staggeredLists = true
})

test('a list below the fold waits to come in while the cascade is on', () => {
  const { getByRole } = render(<List />, { wrapper: MotionProvider })

  expect(getByRole('listitem').style.opacity).toBe('0')
})

test('with the cascade off in the CMS the list is simply there', () => {
  published.staggeredLists = false
  const { getByRole } = render(<List />, { wrapper: MotionProvider })

  expect(getByRole('listitem').style.opacity).toBe('')
})
