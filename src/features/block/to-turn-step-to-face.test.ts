import { expect, test } from 'vitest'

import { toTurnStepToFace } from './to-turn-step-to-face'

test('the face at the front needs no turn', () => {
  expect(toTurnStepToFace(2, 2)).toBe(0)
})

test('a neighbour is one face away either way', () => {
  expect(toTurnStepToFace(0, 1)).toBe(1)
  expect(toTurnStepToFace(0, 3)).toBe(-1)
  expect(toTurnStepToFace(3, 0)).toBe(1)
})

test('the opposite face is two faces forward', () => {
  expect(toTurnStepToFace(1, 3)).toBe(2)
  expect(toTurnStepToFace(3, 1)).toBe(2)
})
