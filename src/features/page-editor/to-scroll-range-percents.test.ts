import { expect, test } from 'vitest'

import { toScrollRangePercents } from './to-scroll-range-percents'

function toChapters(scrollShares: number[]) {
  return scrollShares.map((scrollShare) => ({ scrollShare, isVisible: true }))
}

test('the ranges are the ones Home scrolls: each chapter takes its share of the scroll', () => {
  expect(toScrollRangePercents(toChapters([1, 4]))).toEqual([
    { scrollRangeStartPercent: 0, scrollRangeEndPercent: 20 },
    { scrollRangeStartPercent: 20, scrollRangeEndPercent: 100 },
  ])
})

test('a hidden chapter takes no scroll', () => {
  expect(
    toScrollRangePercents([
      { scrollShare: 10, isVisible: true },
      { scrollShare: 50, isVisible: false },
      { scrollShare: 10, isVisible: true },
    ]),
  ).toEqual([
    { scrollRangeStartPercent: 0, scrollRangeEndPercent: 50 },
    null,
    { scrollRangeStartPercent: 50, scrollRangeEndPercent: 100 },
  ])
})
