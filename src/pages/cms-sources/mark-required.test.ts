// @vitest-environment happy-dom
import { expect, test } from 'vitest'

import { markRequired } from './mark-required'

test('an input is told it is required, and nothing is done without one', () => {
  const input = document.createElement('input')

  markRequired(input)
  markRequired(null)

  expect(input.getAttribute('aria-required')).toBe('true')
})
