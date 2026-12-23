import { expect, type Locator, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'

/**
 * A word longer than the ring (the CMS allows 16 letters) stretches the ring
 * into a pill of the ring's height, keeping the margin «Trascina» has in the
 * 84px ring: (84 − 49.06) / 2, the word measured once in the site's font.
 */
const MARGIN_PX = 17.47
const RING = '[data-cursor-ring]'
const WORDS = ['M'.repeat(16), 'i'.repeat(16)]
const TOLERANCE_PX = 0.5

const RINGS = [
  { name: 'the Block', path: '/', diameter: 84, find: findBlock },
  {
    name: 'a slab',
    path: '/',
    diameter: 92,
    progress: 0.43,
    find: (page: Page) => page.locator('a[data-cursor-wide]').first(),
  },
  {
    name: 'the Block of Percorso',
    path: '/percorso',
    diameter: 88,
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

function readRing(page: Page) {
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
      lines: label.getClientRects().length,
    }
  }, RING)
}

/** Points at the ring's target with `word` on it (the board's own if none) until the ring has grown. */
async function showWord(
  page: Page,
  ring: (typeof RINGS)[number],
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
        Math.round(shown.height) === ring.diameter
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

for (const ring of RINGS) {
  test(`the board's word keeps the ring a circle over ${ring.name}`, async ({
    page,
  }) => {
    await showWord(page, ring, undefined)

    const shown = await readRing(page)
    expect(shown.width).toBeCloseTo(ring.diameter, 1)
    expect(shown.height).toBeCloseTo(ring.diameter, 1)
    expect(Math.abs(shown.left - shown.right)).toBeLessThan(TOLERANCE_PX)
  })

  for (const word of WORDS) {
    test(`${word.slice(0, 3)}… stays inside the ring over ${ring.name}`, async ({
      page,
    }) => {
      await showWord(page, ring, word)

      const shown = await readRing(page)
      expect(shown.lines).toBe(1)
      expect(shown.height).toBeCloseTo(ring.diameter, 0)
      expect(
        Math.abs(
          shown.width -
            Math.max(ring.diameter, shown.textWidth + 2 * MARGIN_PX),
        ),
      ).toBeLessThan(TOLERANCE_PX)
      expect(Math.min(shown.left, shown.right)).toBeGreaterThan(
        MARGIN_PX - TOLERANCE_PX,
      )
      expect(Math.min(shown.top, shown.bottom)).toBeGreaterThan(0)
    })
  }
}
