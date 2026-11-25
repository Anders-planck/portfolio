import { expect, test } from 'vitest'

import { toMovedChapters } from './to-moved-chapters'

test('a chapter moves one place up or down', () => {
  expect(toMovedChapters(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
  expect(toMovedChapters(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b'])
})

test('a move past either end changes nothing', () => {
  expect(toMovedChapters(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  expect(toMovedChapters(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
})
