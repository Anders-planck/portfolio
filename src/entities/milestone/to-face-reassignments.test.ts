import { expect, test } from 'vitest'

import {
  toFaceNumberOfPosition,
  toFaceReassignments,
} from './to-face-reassignments'

const keys = (...names: string[]) => names.map((key) => ({ key }))

test('moving a step up swaps its face with the step above', () => {
  expect(toFaceReassignments(keys('a', 'b', 'c'), 1, -1)).toEqual([
    { key: 'b', faceNumber: 1 },
    { key: 'a', faceNumber: 2 },
  ])
})

test('moving a step down swaps its face with the step below', () => {
  expect(toFaceReassignments(keys('a', 'b', 'c'), 1, 1)).toEqual([
    { key: 'b', faceNumber: 3 },
    { key: 'c', faceNumber: 2 },
  ])
})

test('moving past either end changes nothing', () => {
  expect(toFaceReassignments(keys('a', 'b'), 0, -1)).toEqual([])
  expect(toFaceReassignments(keys('a', 'b'), 1, 1)).toEqual([])
})

test('past the fourth step the faces start over, so every step has one', () => {
  expect(toFaceNumberOfPosition(0)).toBe(1)
  expect(toFaceNumberOfPosition(3)).toBe(4)
  expect(toFaceNumberOfPosition(4)).toBe(1)
  expect(
    toFaceReassignments(keys('a', 'b', 'c', 'd', 'e'), 3, 1).map(
      ({ faceNumber }) => faceNumber,
    ),
  ).toEqual([1, 4])
})
