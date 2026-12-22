import { expect, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import {
  applyProjectDifferences,
  CHAPTER_IDS,
  findAddedParts,
  PROJECTS,
} from './project-mockup.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'
import { openMockupFrame } from './visual/mockup-page'
import { readPainted } from './visual/painted'

const VIEWPORT = { width: 1440, height: 900 }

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
      })
      await applyProjectDifferences(mockup, project, chapterIndex)
      // Hidden for the reading only: they keep their room.
      for (const part of findAddedParts(page)) {
        for (const element of await part.all()) {
          await element.evaluate((node: HTMLElement) => {
            node.setAttribute('inert', '')
            node.setAttribute('data-added', '')
          })
        }
      }
      const painted = await readPainted(mockup)
      expect(painted.length, chapterId).toBeGreaterThan(15)
      expect(await readPainted(page), chapterId).toEqual(painted)
      await mockup.close()
    }
  })
}
