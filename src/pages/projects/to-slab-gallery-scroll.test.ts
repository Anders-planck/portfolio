import { expect, test } from 'vitest'

import {
  toCentredSlabPosition,
  toGalleryScrollLengthInViewports,
  toProgressOfSlab,
} from './to-slab-gallery-scroll'

test('the scroll length grows with the slab count and is none for one slab', () => {
  expect(toGalleryScrollLengthInViewports(0)).toBe(0)
  expect(toGalleryScrollLengthInViewports(1)).toBe(0)
  expect(toGalleryScrollLengthInViewports(3)).toBeCloseTo(1.03)
  expect(toGalleryScrollLengthInViewports(9)).toBeCloseTo(4.11)
})

test('the middle of the scroll centres the middle slab', () => {
  expect(toCentredSlabPosition(0.5, 5)).toBe(2)
  expect(toCentredSlabPosition(0, 5)).toBe(0)
  expect(toCentredSlabPosition(1, 5)).toBe(4)
})

test('a progress outside the gallery is held at its ends', () => {
  expect(toCentredSlabPosition(-0.4, 5)).toBe(0)
  expect(toCentredSlabPosition(1.7, 5)).toBe(4)
  expect(toCentredSlabPosition(0.5, 1)).toBe(0)
})

test('the progress of a slab is where that slab is centred', () => {
  expect(toProgressOfSlab(3, 5)).toBe(0.75)
  expect(toCentredSlabPosition(toProgressOfSlab(3, 5), 5)).toBe(3)
  expect(toProgressOfSlab(0, 1)).toBe(0)
})

test('a scroll within a pixel or two of a slab rests on it', () => {
  // Slab 1 of 9 sits at 462.5px of 3700; the page scrolls to 462.
  expect(toCentredSlabPosition(462 / 3700, 9)).toBe(1)
  expect(toCentredSlabPosition(470 / 3700, 9)).not.toBe(1)
})
