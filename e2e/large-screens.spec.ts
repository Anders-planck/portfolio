import { expect, test } from '@playwright/test'

import {
  DEMO_PATH,
  findBlock,
  findFrontFace,
  readBlockCentre,
} from './immersive-stage.fixture'
import { publishSeedNote } from './note-seed.fixture'
import { openLavori, scrollGalleryTo } from './visual/lavori-page'
import { LARGE_VIEWPORT } from './visual/page-fidelity'

test.beforeAll(publishSeedNote)

/*
 * Large screens (block 9): the page grows with the window, a rem is 21.33px
 * at 2560×1440. What the pointer does is still counted in pixels, as on the
 * boards, and nothing reads a 16px rem.
 */

test('on a large screen a drag turns the Block by the same pixels', async ({
  page,
}) => {
  await page.setViewportSize(LARGE_VIEWPORT)
  await page.goto(DEMO_PATH)
  const block = findBlock(page)
  await expect(block).toBeVisible()
  const centre = await readBlockCentre(page)
  await page.mouse.move(centre.left, centre.top)
  await page.mouse.down()
  // The 1280px drag of `block.spec.ts`: a quarter turn, whatever the rem.
  await page.mouse.move(centre.left + 120, centre.top, { steps: 8 })
  await expect(block.locator('[data-dragging]')).toHaveCount(1)
  await page.mouse.up()
  await expect(findFrontFace(page)).toContainText('Quarta faccia')
})

test('on a large screen the slab under the pointer comes forward', async ({
  page,
}) => {
  await page.setViewportSize(LARGE_VIEWPORT)
  await openLavori(page)
  await scrollGalleryTo(page, 0.5)
  const slabs = page.getByRole('main').getByRole('listitem')
  await expect(slabs.nth(4)).toHaveAttribute('data-centred', 'true')
  await slabs.nth(5).hover()
  await expect(slabs.nth(5)).toHaveAttribute('data-centred', 'true')
})

/**
 * The browser's zoom on a 2560×1440 window: at 200% the page is 1280×720 CSS
 * pixels, at 300% 853×480. The rem goes back to 16px and nothing is cut.
 */
const ZOOMS = [
  { zoom: 2, viewport: { width: 1280, height: 720 } },
  { zoom: 3, viewport: { width: 853, height: 480 } },
]
const PAGES = [
  '/',
  '/lavori',
  '/percorso',
  '/lavori/leco',
  '/note',
  '/note/review-agenti',
  '/questa-pagina-non-esiste',
]

for (const { zoom, viewport } of ZOOMS) {
  for (const path of PAGES) {
    test(`${path} zoomed to ${String(zoom * 100)}% on a large screen cuts nothing`, async ({
      browser,
    }) => {
      const { baseURL } = test.info().project.use
      const context = await browser.newContext({
        viewport,
        deviceScaleFactor: zoom,
        ...(baseURL !== undefined && { baseURL }),
      })
      const page = await context.newPage()
      await page.goto(path)
      await expect(page.getByRole('banner')).toBeVisible()
      const fit = await page.evaluate(() => ({
        rem: Number.parseFloat(
          getComputedStyle(document.documentElement).fontSize,
        ),
        pageWidth: document.documentElement.scrollWidth,
        headerRight: Math.max(
          ...[...document.querySelectorAll('header *')]
            .map((element) => element.getBoundingClientRect())
            .filter((box) => box.width > 0 && box.height > 0)
            .map((box) => box.right),
        ),
      }))
      expect(fit.rem).toBe(16)
      expect(fit.pageWidth, 'no sideways scroll').toBeLessThanOrEqual(
        viewport.width,
      )
      expect(fit.headerRight, 'the header’s last control').toBeLessThanOrEqual(
        viewport.width,
      )
      await context.close()
    })
  }
}
