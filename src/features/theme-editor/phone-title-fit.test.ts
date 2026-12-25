import { expect, test } from 'vitest'

import {
  isWiderThanPhone,
  toLayoutMaxRatio,
  toRatioMax,
  toWidestWord,
} from './phone-title-fit'
import { MEASURED_EM, measureFixtureEm } from './phone-title-fit.fixture'

test('the widest word of every title counts, line by line', () => {
  expect(
    toWidestWord(
      ['Lavori', 'Work', 'Projets', 'Projekte', 'Software\nEngineer.'],
      measureFixtureEm,
    ),
  ).toEqual({ word: 'Engineer.', widthEm: 4.087 })
})

test('titles with no words have no widest word', () => {
  expect(toWidestWord(['', ' \n '], measureFixtureEm)).toBeNull()
})

test.each([
  [16, 1.32],
  [20, 1.27],
])(
  'at base %i the ratio stops where «Engineer.» still fits the phone: %f',
  (basePx, ratio) => {
    const limit = toLayoutMaxRatio(basePx, 4.087)

    expect(limit).toBe(ratio)
    expect(isWiderThanPhone(4.087, basePx, limit)).toBe(false)
    expect(isWiderThanPhone(4.087, basePx, limit + 0.01)).toBe(true)
  },
)

test('at today’s scale «Sviluppatore.» fits the phone and «Sviluppatrice.» does not', () => {
  expect(isWiderThanPhone(MEASURED_EM['Sviluppatore.'] ?? 0, 16, 1.25)).toBe(
    false,
  )
  expect(isWiderThanPhone(MEASURED_EM['Sviluppatrice.'] ?? 0, 16, 1.25)).toBe(
    true,
  )
})

test('the slider ends at the layout’s limit, inside its own range', () => {
  const range = { min: 1.1, max: 1.5 }

  expect(toRatioMax(16, 4.087, range)).toBe(1.32)
  expect(toRatioMax(16, 1, range)).toBe(1.5)
  expect(toRatioMax(16, 20, range)).toBe(1.1)
})
