import { expect, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { PERCORSO_CHAPTERS } from './percorso-mockup.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'
import {
  applyCopyDifferences,
  applyThemeLineHeight,
} from './visual/mockup-differences'
import { openMockupFrame } from './visual/mockup-page'
import { readPainted } from './visual/painted'

const VIEWPORT = { width: 1440, height: 900 }

test('every fill, edge, radius and line of text is the mockup’s, chapter by chapter', async ({
  page,
  context,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/percorso')
  await expect(findBlock(page)).toBeVisible()
  for (const [chapterIndex, chapter] of PERCORSO_CHAPTERS.entries()) {
    const progress = (chapterIndex + 0.5) / PERCORSO_CHAPTERS.length
    await scrollToProgress(page, progress)
    await expect(page.locator(`#${chapter.id}`)).toHaveAttribute(
      'data-active',
      'true',
    )
    await waitForStillness(page)
    const mockup = await context.newPage()
    await mockup.setViewportSize(VIEWPORT)
    await openMockupFrame(mockup, 'Percorso', progress)
    await applyThemeLineHeight(mockup)
    await applyCopyDifferences(mockup, await chapter.differences(page, mockup))
    const painted = await readPainted(mockup)
    // The control, the hint, the index and the bar alone are more than this.
    expect(painted.length, chapter.id).toBeGreaterThan(15)
    expect(await readPainted(page), chapter.id).toEqual(painted)
    await mockup.close()
  }
})
