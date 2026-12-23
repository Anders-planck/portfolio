import { expect } from '@playwright/test'

/**
 * The margin around a word that stretches the cursor ring into a pill:
 * «Trascina»'s in the 84px ring, (84 − 49.06) / 2, as globals.css writes it.
 */
export const CURSOR_MARGIN_PX = 17.47
const TOLERANCE_PX = 0.5

/** A word and the pill drawn around it, as measured on the page. */
export interface DrawnWord {
  lineCount: number
  textWidth: number
  width: number
  height: number
  left: number
  right: number
}

/** One line, the ring's height, as wide as the word and its margins or the circle. */
export function expectPillAroundWord(drawn: DrawnWord, diameterPx: number) {
  expect(drawn.lineCount).toBe(1)
  expect(drawn.height).toBeCloseTo(diameterPx, 0)
  expect(
    Math.abs(
      drawn.width -
        Math.max(diameterPx, drawn.textWidth + 2 * CURSOR_MARGIN_PX),
    ),
  ).toBeLessThan(TOLERANCE_PX)
  expect(Math.min(drawn.left, drawn.right)).toBeGreaterThan(
    CURSOR_MARGIN_PX - TOLERANCE_PX,
  )
}
