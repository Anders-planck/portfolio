import { expect, test } from 'vitest'

import { toStableJson } from './stablejson'

test('writes the same text for the same data in any key order, nested too', () => {
  expect(
    toStableJson({
      beta: 1,
      alpha: { delta: [{ yarn: 1, xray: 2 }], gamma: null },
    }),
  ).toBe(
    toStableJson({
      alpha: { gamma: null, delta: [{ xray: 2, yarn: 1 }] },
      beta: 1,
    }),
  )
})

test('writes different text for different data', () => {
  expect(toStableJson({ alpha: 1 })).not.toBe(toStableJson({ alpha: 2 }))
  expect(toStableJson([1, 2])).not.toBe(toStableJson([2, 1]))
})
