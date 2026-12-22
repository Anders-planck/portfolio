import { fileURLToPath } from 'node:url'

import { expect, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import {
  applyProjectDifferences,
  CHAPTER_IDS,
  findAddedParts,
  PROJECTS,
} from './project-mockup.fixture'
import { scrollToProgress } from './visual/home-frame'
import { expectToOverlayMockup } from './visual/page-fidelity'

/**
 * Every project page against its mockup, chapter by chapter, at 1440×900
 * (`project-mockup.fixture.ts` lists the differences).
 */
const VIEWPORT = { width: 1440, height: 900 }

// On Linux, Chromium gives text on an opaque card coloured (subpixel) edges and
// the same text in the mockup's layer grey ones: fontconfig draws both grey.
test.use({
  launchOptions: {
    env: {
      ...(process.env as Record<string, string>),
      FONTCONFIG_FILE: fileURLToPath(
        new URL('./visual/grey-text.fonts.conf', import.meta.url),
      ),
    },
  },
})

/**
 * The header is the site's one header, not this mockup's (resolution 1), with
 * the breadcrumb under it; `site-shell.spec.ts` covers the header and
 * `project-details.spec.ts` the breadcrumb.
 */
const HEADER_MASK = { left: 0, top: 0, width: 1440, height: 112 }

for (const project of PROJECTS) {
  for (const [chapterIndex, chapterId] of CHAPTER_IDS.entries()) {
    test(`${project.slug} at ${chapterId} overlays its mockup`, async ({
      page,
      browser,
    }) => {
      const progress = (chapterIndex + 0.5) / CHAPTER_IDS.length
      await page.setViewportSize(VIEWPORT)
      await page.goto(`/lavori/${project.slug}`)
      await expect(findBlock(page)).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await scrollToProgress(page, progress)
      await expect(page.locator(`#${chapterId}`)).toHaveAttribute(
        'data-active',
        'true',
      )
      const masks = [HEADER_MASK]
      for (const part of findAddedParts(page).slice(1)) {
        const box = (await part.isVisible()) ? await part.boundingBox() : null
        if (box !== null) {
          masks.push({
            left: box.x,
            top: box.y,
            width: box.width,
            height: box.height,
          })
        }
      }
      await expectToOverlayMockup({
        page,
        browser,
        label: `${project.slug}-${chapterId}`,
        mockup: {
          name: 'ProgettoView',
          progress,
          props: { slug: project.slug },
          prepare: (mockup) =>
            applyProjectDifferences(mockup, project, chapterIndex),
        },
        masks,
      })
    })
  }
}
