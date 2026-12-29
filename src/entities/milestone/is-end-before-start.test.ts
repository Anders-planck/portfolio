/* eslint-disable boundaries/dependencies -- The CMS holds back the save the
   server refuses, so this test runs both on the same dates: the copy cannot
   drift from `areMilestoneFieldsInLimits` unseen. */
import { expect, test } from 'vitest'

import { areMilestoneFieldsInLimits } from '../../../convex/model/content/milestone'
import { isEndBeforeStart } from './is-end-before-start'

test('an end in an earlier year or an earlier month is before the start', () => {
  expect(
    isEndBeforeStart({ year: 2023, month: 3 }, { year: 2019, month: 10 }),
  ).toBe(true)
  expect(
    isEndBeforeStart({ year: 2023, month: 3 }, { year: 2023, month: 2 }),
  ).toBe(true)
})

test('a year without its month is its whole year, as the server reads it', () => {
  const startedOn = { year: 2025, month: 8 }

  expect(isEndBeforeStart(startedOn, { year: 2025, month: null })).toBe(false)
  expect(isEndBeforeStart(startedOn, { year: 2024, month: null })).toBe(true)
  expect(isEndBeforeStart(startedOn, { year: 2025, month: 7 })).toBe(true)
})

test('an end in the same month or later is not', () => {
  expect(
    isEndBeforeStart({ year: 2023, month: 3 }, { year: 2023, month: 3 }),
  ).toBe(false)
  expect(
    isEndBeforeStart({ year: 2023, month: 3 }, { year: 2024, month: 1 }),
  ).toBe(false)
})

test('it holds back exactly the periods the server refuses', () => {
  const dates = [2022, 2023, 2024].flatMap((year) =>
    [null, 1, 3, 12].map((month) => ({ year, month })),
  )
  const pairs = dates.flatMap((startedOn) =>
    dates.map((endedOn) => ({ startedOn, endedOn })),
  )

  expect(
    pairs.filter(
      ({ startedOn, endedOn }) =>
        isEndBeforeStart(startedOn, endedOn) ===
        areMilestoneFieldsInLimits({ startedOn, endedOn }),
    ),
  ).toEqual([])
})
