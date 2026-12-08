import { expect, test } from 'vitest'

import { contrastRatio, parseRgb } from './contrast'

test('black on white is 21 to 1', () => {
  expect(contrastRatio('rgb(0, 0, 0)', 'rgb(255, 255, 255)')).toBeCloseTo(21, 1)
})

test('the same colour on itself is 1 to 1', () => {
  expect(contrastRatio('rgb(120, 40, 200)', 'rgb(120, 40, 200)')).toBe(1)
})

test('a light grey on white falls under the 4.5 AA line', () => {
  expect(
    contrastRatio('rgb(200, 200, 200)', 'rgb(255, 255, 255)'),
  ).toBeLessThan(4.5)
})

test('a colour the browser could not resolve has no reading', () => {
  expect(parseRgb('')).toBeNull()
  expect(contrastRatio('', 'rgb(0, 0, 0)')).toBeNull()
})

test('rgba and the space syntax are read by their three channels', () => {
  expect(parseRgb('rgba(1, 2, 3, 0.5)')).toEqual([1, 2, 3])
  expect(parseRgb('rgb(1 2 3)')).toEqual([1, 2, 3])
})
