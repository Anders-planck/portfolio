// @vitest-environment happy-dom
import { expect, test } from 'vitest'

import { followParallax } from './follow-parallax'

function movePointer(clientX: number, clientY: number, pointerType = 'mouse') {
  window.dispatchEvent(
    new PointerEvent('pointermove', { pointerType, clientX, clientY }),
  )
}

test('the element drifts against a mouse and goes back on cleanup', () => {
  const element = document.createElement('div')
  const stop = followParallax(element, { xPx: -10, yPx: -6 })
  movePointer(window.innerWidth, 0)
  expect(element.style.transform).toBe('translate(-10px, 6px)')
  movePointer(0, 0, 'touch')
  expect(element.style.transform).toBe('translate(-10px, 6px)')
  stop()
  expect(element.style.transform).toBe('')
})
