import { afterAll, beforeAll } from 'vitest'

/**
 * happy-dom rejects the `finished` promise of the animations a
 * SegmentedControl cancels on unmount, and nothing handles it there.
 * Without Web Animations the control does not animate. Call it at the top
 * of a test file.
 */
export function runWithoutWebAnimations() {
  const animate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
  beforeAll(() => {
    Object.defineProperty(Element.prototype, 'animate', {
      value: undefined,
      configurable: true,
    })
  })
  afterAll(() => {
    if (animate !== undefined) {
      Object.defineProperty(Element.prototype, 'animate', animate)
    }
  })
}
