import { expect, test } from 'vitest'

import { toScrollRanges } from './to-scroll-ranges'

test('the mockup shares give the mockup ranges', () => {
  const ranges = toScrollRanges(
    [15, 18, 20, 16, 16, 15].map((scrollShare) => ({
      scrollShare,
      isVisible: true,
    })),
  )
  expect(ranges.map((range) => range && [range.start, range.end])).toEqual([
    [0, 15],
    [15, 33],
    [33, 53],
    [53, 69],
    [69, 85],
    [85, 100],
  ])
})

test('a hidden chapter takes no scroll', () => {
  expect(
    toScrollRanges([
      { scrollShare: 10, isVisible: true },
      { scrollShare: 50, isVisible: false },
      { scrollShare: 10, isVisible: true },
    ]),
  ).toEqual([{ start: 0, end: 50 }, null, { start: 50, end: 100 }])
})
