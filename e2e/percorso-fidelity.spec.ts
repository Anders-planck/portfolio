import { expect, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { PERCORSO_CHAPTERS } from './percorso-mockup.fixture'
import { scrollToProgress } from './visual/home-frame'
import {
  applyCopyDifferences,
  applyThemeLineHeight,
} from './visual/mockup-differences'
import { expectToOverlayMockup } from './visual/page-fidelity'

/**
 * Percorso against its mockup, chapter by chapter, at 1440×900. The mockup
 * says what the page says: only the listed differences are written into it
 * (`percorso-mockup.fixture.ts`).
 */
const VIEWPORT = { width: 1440, height: 900 }

/**
 * The header is the site's one header, not this mockup's (resolution 1):
 * `site-shell.spec.ts` covers it.
 */
const HEADER_MASK = { left: 0, top: 0, width: 1440, height: 88 }

for (const [chapterIndex, chapter] of PERCORSO_CHAPTERS.entries()) {
  test(`Percorso at ${chapter.id} overlays its mockup`, async ({
    page,
    browser,
  }) => {
    const progress = (chapterIndex + 0.5) / PERCORSO_CHAPTERS.length
    await page.setViewportSize(VIEWPORT)
    await page.goto('/percorso')
    await expect(findBlock(page)).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await scrollToProgress(page, progress)
    await expect(page.locator(`#${chapter.id}`)).toHaveAttribute(
      'data-active',
      'true',
    )
    const differences = await chapter.differences(page)
    await expectToOverlayMockup({
      page,
      browser,
      label: `percorso-${chapter.id}`,
      mockup: {
        name: 'Percorso',
        progress,
        prepare: async (mockup) => {
          await applyThemeLineHeight(mockup)
          await applyCopyDifferences(mockup, differences)
        },
      },
      masks: [HEADER_MASK],
    })
  })
}
