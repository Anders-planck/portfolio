import { expect, type Locator, type Page } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'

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

const RING = '[data-cursor-ring]'

/** Where a word appears in the cursor ring, at the board's diameter. */
interface CursorRing {
  name: string
  path: string
  diameterPx: number
  /** How far down the Stage the target is. */
  progress?: number
  find: (page: Page) => Locator
}

/** The ring over a slab: the widest, and the one the CMS preview draws. */
export const SLAB_RING: CursorRing = {
  name: 'a slab',
  path: '/',
  diameterPx: 92,
  progress: 0.43,
  find: (page: Page) => page.locator('a[data-cursor-wide]').first(),
}

/** The rings a word appears in, at the board's diameters. */
export const CURSOR_RINGS: readonly CursorRing[] = [
  { name: 'the Block', path: '/', diameterPx: 84, find: findBlock },
  SLAB_RING,
  {
    name: 'the Block of Percorso',
    path: '/percorso',
    diameterPx: 88,
    find: findBlock,
  },
]

async function pointAt(page: Page, target: Locator) {
  const box = await target.boundingBox()
  const left = (box?.x ?? 0) + (box?.width ?? 0) / 2
  const top = (box?.y ?? 0) + (box?.height ?? 0) / 2
  await page.mouse.move(left - 4, top)
  await page.mouse.move(left, top)
}

export function readRing(page: Page) {
  return page.evaluate((selector) => {
    const ring = document.querySelector(selector)
    const label = ring?.querySelector('span')
    if (ring === null || label === null || label === undefined) {
      throw new Error('The cursor ring or its label is missing')
    }
    const outer = ring.getBoundingClientRect()
    const text = label.getBoundingClientRect()
    return {
      text: label.textContent,
      left: text.left - outer.left,
      right: outer.right - text.right,
      top: text.top - outer.top,
      bottom: outer.bottom - text.bottom,
      width: outer.width,
      height: outer.height,
      textWidth: text.width,
      lineCount: label.getClientRects().length,
    }
  }, RING)
}

/** Points at the ring's target with `word` on it (the board's own if none) until the ring has grown. */
export async function showWord(
  page: Page,
  ring: CursorRing,
  word: string | undefined,
) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(ring.path)
  await expect(findBlock(page)).toBeVisible()
  await waitForStillness(page)
  await page.mouse.move(300, 700)
  if (ring.progress !== undefined) {
    await scrollToProgress(page, ring.progress)
  }
  const target = ring.find(page)
  if (word !== undefined) {
    await target.evaluate((element, label) => {
      // The word on the target and every labelled part inside it.
      for (const labelled of [
        element.closest('[data-cursor]'),
        ...element.querySelectorAll('[data-cursor]'),
      ]) {
        labelled?.setAttribute('data-cursor', label)
      }
    }, word)
  }
  // Until the pointer is on it and the ring has finished growing.
  await expect
    .poll(async () => {
      await pointAt(page, target)
      const shown = await readRing(page)
      return (
        (word === undefined ? shown.text !== '' : shown.text === word) &&
        Math.round(shown.height) === ring.diameterPx
      )
    })
    .toBe(true)
  await expect
    .poll(async () => {
      const before = await readRing(page)
      await page.waitForTimeout(300)
      return (await readRing(page)).width === before.width
    })
    .toBe(true)
}
