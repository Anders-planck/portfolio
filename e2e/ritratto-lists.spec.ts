import { expect, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'
import { readCoveredWords } from './visual/covered-words'
import { scrollGalleryTo } from './visual/lavori-page'

/** The boards' windows and the low and narrow ones they do not draw. */
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1366, height: 640 },
  { width: 390, height: 844 },
  { width: 320, height: 640 },
] as const
const LOCALE_PREFIXES = ['', '/en', '/fr', '/de'] as const

for (const { width, height } of VIEWPORTS) {
  for (const path of ['/lavori', '/note']) {
    test(`at ${String(width)}×${String(height)} the portrait of ${path} covers no words, in every language`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      for (const prefix of LOCALE_PREFIXES) {
        await page.goto(prefix + path)
        await waitForEntrances(page)
        // Under 42rem the slabs leave the Lavori's portrait no room, and at
        // 320px a long title may not either.
        if (width > 320) {
          await expect(page.locator('[data-ritratto]:visible')).toHaveCount(
            path === '/lavori' && height < 672 ? 0 : 1,
          )
        }
        // The slabs pass by the portrait as the page scrolls.
        const isGallery = path === '/lavori' && width >= 1024
        for (const progress of isGallery ? [0, 0.3, 0.6, 1] : [0]) {
          if (isGallery) {
            await scrollGalleryTo(page, progress)
            await waitForEntrances(page)
          }
          expect(
            await readCoveredWords(page),
            `${prefix + path} at ${String(progress)}`,
          ).toEqual([])
        }
      }
    })
  }
}
