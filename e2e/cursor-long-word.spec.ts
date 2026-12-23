import { expect, test } from '@playwright/test'

import {
  CURSOR_RINGS,
  expectPillAroundWord,
  readRing,
  showWord,
} from './cursor-pill.fixture'

/**
 * A word longer than the ring (the CMS allows 16 letters) stretches the ring
 * into a pill of the ring's height, keeping the margin «Trascina» has in the
 * 84px ring (`cursor-pill.fixture.ts`).
 */
const WORDS = ['M'.repeat(16), 'i'.repeat(16)]
const TOLERANCE_PX = 0.5

for (const ring of CURSOR_RINGS) {
  test(`the board's word keeps the ring a circle over ${ring.name}`, async ({
    page,
  }) => {
    await showWord(page, ring, undefined)

    const shown = await readRing(page)
    expect(shown.width).toBeCloseTo(ring.diameterPx, 1)
    expect(shown.height).toBeCloseTo(ring.diameterPx, 1)
    expect(Math.abs(shown.left - shown.right)).toBeLessThan(TOLERANCE_PX)
  })

  for (const word of WORDS) {
    test(`${word.slice(0, 3)}… stays inside the ring over ${ring.name}`, async ({
      page,
    }) => {
      await showWord(page, ring, word)

      const shown = await readRing(page)
      expectPillAroundWord(shown, ring.diameterPx)
      expect(Math.min(shown.top, shown.bottom)).toBeGreaterThan(0)
    })
  }
}
