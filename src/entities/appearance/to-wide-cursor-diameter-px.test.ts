import { expect, test } from 'vitest'

import { toWideCursorDiameterPx } from './to-wide-cursor-diameter-px'

test('the slab’s ring is 8 pixels wider than the label’s', () => {
  expect(toWideCursorDiameterPx(84)).toBe(92)
})
