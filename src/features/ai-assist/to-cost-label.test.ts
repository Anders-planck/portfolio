import { expect, test } from 'vitest'

import { toCostLabel } from './to-cost-label'

test('a cost is shown in dollars with the digits a run costs', () => {
  expect(toCostLabel(0.0123)).toContain('0,0123')
  expect(toCostLabel(10)).toContain('10')
})
