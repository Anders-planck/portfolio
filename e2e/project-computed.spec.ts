import { expect } from '@playwright/test'

import { test } from './cms-test'
import { findBlock } from './immersive-stage.fixture'
import {
  applyProjectDifferences,
  CHAPTER_IDS,
  PROJECTS,
  rewriteMockupSource,
} from './project-mockup.fixture'
import { waitForStillness } from './stillness.fixture'
import { setTestReadings } from './test-readings'
import { scrollToProgress } from './visual/home-frame'
import { openMockupFrame } from './visual/mockup-page'
import { readPainted } from './visual/painted'

const VIEWPORT = { width: 1440, height: 900 }

test.beforeAll(({ testSignInSecret }) => {
  setTestReadings(testSignInSecret, true)
})

for (const project of PROJECTS) {
  test(`${project.slug}: every fill, edge, radius and line of text is the mockup’s`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize(VIEWPORT)
    await page.goto(`/lavori/${project.slug}`)
    await expect(findBlock(page)).toBeVisible()
    for (const [chapterIndex, chapterId] of CHAPTER_IDS.entries()) {
      const progress = (chapterIndex + 0.5) / CHAPTER_IDS.length
      await scrollToProgress(page, progress)
      await expect(page.locator(`#${chapterId}`)).toHaveAttribute(
        'data-active',
        'true',
      )
      await waitForStillness(page)
      const mockup = await context.newPage()
      await mockup.setViewportSize(VIEWPORT)
      await openMockupFrame(mockup, 'ProgettoView', progress, {
        props: { slug: project.slug },
        rewrite: rewriteMockupSource,
      })
      await applyProjectDifferences(mockup)
      const painted = await readPainted(mockup)
      expect(painted.length, chapterId).toBeGreaterThan(15)
      expect(await readPainted(page), chapterId).toEqual(painted)
      await mockup.close()
    }
  })
}
