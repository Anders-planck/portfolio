import { expect, test } from 'vitest'

import type { FaceNumber } from './milestone-draft'
import { toFreeFaceNumber, toSwapNeighbour } from './to-face-swap'

const rows = (...faces: FaceNumber[]) =>
  faces.map((faceNumber, index) => ({ key: `s${String(index)}`, faceNumber }))

test('a step moving down swaps with the step below it in the list', () => {
  expect(toSwapNeighbour(rows(1, 2, 3), 0, 1)?.key).toBe('s1')
})

test('a step moving up swaps with the step above it', () => {
  expect(toSwapNeighbour(rows(1, 2, 3), 2, -1)?.key).toBe('s1')
})

test('there is no neighbour past either end', () => {
  expect(toSwapNeighbour(rows(1, 2), 0, -1)).toBeNull()
  expect(toSwapNeighbour(rows(1, 2), 1, 1)).toBeNull()
})

test('a swap is between the faces the steps wear, whatever they are', () => {
  // Faces 1, 1, 2, 4: the move works on the values, not on 1, 2, 3, 4.
  const list = rows(1, 1, 2, 4)
  expect(toSwapNeighbour(list, 1, 1)?.faceNumber).toBe(2)
})

test('a new step takes the first face no step wears', () => {
  expect(toFreeFaceNumber(rows(1, 2, 4))).toBe(3)
  expect(toFreeFaceNumber([])).toBe(1)
})

test('with every face taken a new step starts over on the first', () => {
  expect(toFreeFaceNumber(rows(1, 2, 3, 4))).toBe(1)
})
