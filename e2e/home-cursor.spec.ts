import { expect, type Locator, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'

/**
 * The cursor ring's sizes on Home, as in the mockup: 32 at rest, 56 over a
 * link, 84 over the Block, 24 while the Block is dragged, 92 over a slab.
 */
const RING = '[data-cursor-ring]'
const VIEWPORT = { width: 1440, height: 900 }

function expectRingSize(page: Page, size: number) {
  return expect
    .poll(() =>
      page.evaluate(
        (selector) =>
          Math.round(
            document.querySelector(selector)?.getBoundingClientRect().width ??
              0,
          ),
        RING,
      ),
    )
    .toBe(size)
}

/** Moves the pointer onto the middle of `target`, in two steps so it counts as a move. */
async function pointAtCentre(page: Page, target: Locator) {
  const box = await target.boundingBox()
  const centre = {
    left: (box?.x ?? 0) + (box?.width ?? 0) / 2,
    top: (box?.y ?? 0) + (box?.height ?? 0) / 2,
  }
  await page.mouse.move(centre.left - 4, centre.top)
  await page.mouse.move(centre.left, centre.top)
  return centre
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  await waitForStillness(page)
})

test('the ring is 32 at rest and 56 over a link', async ({ page }) => {
  await page.mouse.move(296, 700)
  await page.mouse.move(300, 700)
  await expectRingSize(page, 32)
  await pointAtCentre(
    page,
    page.getByRole('link', { name: 'Tutti i lavori' }).first(),
  )
  await expectRingSize(page, 56)
})

test('the ring is 84 over the Block and 24 while it is dragged', async ({
  page,
}) => {
  const centre = await pointAtCentre(page, findBlock(page))
  await expectRingSize(page, 84)
  await page.mouse.down()
  await page.mouse.move(centre.left + 60, centre.top + 4, { steps: 6 })
  await expectRingSize(page, 24)
  await page.mouse.up()
})

test('the ring is 92 over a slab', async ({ page }) => {
  await page.mouse.move(300, 700)
  await scrollToProgress(page, 0.43)
  const slab = page.locator('a[data-cursor-wide]').first()
  // The slab glides into place after the scroll: point at it until it is there.
  await expect
    .poll(async () => {
      await pointAtCentre(page, slab)
      return page.evaluate(
        (selector) =>
          Math.round(
            document.querySelector(selector)?.getBoundingClientRect().width ??
              0,
          ),
        RING,
      )
    })
    .toBe(92)
})
