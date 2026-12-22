// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { ScatteredPieces } from './scattered-pieces'

afterEach(cleanup)

test('the five pieces are decoration, hidden from assistive technology', () => {
  const { container } = render(<ScatteredPieces />)

  const scene = container.firstElementChild
  expect(scene?.getAttribute('aria-hidden')).toBe('true')
  expect(scene?.children).toHaveLength(5)
})
