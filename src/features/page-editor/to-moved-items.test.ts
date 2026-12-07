import { expect, test } from 'vitest'

import { toMovedItems } from './to-moved-items'

test('a chapter moves one place up or down', () => {
  expect(toMovedItems(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
  expect(toMovedItems(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b'])
})

test('a move past either end changes nothing', () => {
  expect(toMovedItems(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  expect(toMovedItems(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
})
