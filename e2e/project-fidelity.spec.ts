import { expect } from '@playwright/test'

import { test } from './cms-test'
import { findBlock } from './immersive-stage.fixture'
import {
  applyProjectDifferences,
  CHAPTER_IDS,
  PROJECTS,
  rewriteMockupSource,
} from './project-mockup.fixture'
import { setTestReadings } from './test-readings'
import { scrollToProgress } from './visual/home-frame'
import {
  expectToOverlayMockup,
  LARGE_VIEWPORT,
  readHeaderMask,
  VIEWPORT,
} from './visual/page-fidelity'

/**
 * Every project page against its mockup, chapter by chapter, at 1440×900
 * (`project-mockup.fixture.ts` lists the differences).
 */
/**
 * The header is the site's one header, not this mockup's (resolution 1);
 * `site-shell.spec.ts` covers it.
 */
const HEADER_MASK = { left: 0, top: 0, width: 1440, height: 84 }

test.beforeAll(({ testSignInSecret }) => {
  setTestReadings(testSignInSecret, true)
})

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
      await expectToOverlayMockup({
        page,
        browser,
        label: `${project.slug}-${chapterId}`,
        mockup: {
          name: 'ProgettoView',
          progress,
          props: { slug: project.slug },
          rewrite: rewriteMockupSource,
          prepare: applyProjectDifferences,
        },
        masks: [HEADER_MASK],
      })
    })
  }
}

/** The architecture chapter's place in the scroll. */
const ARCHITECTURE_PROGRESS =
  (CHAPTER_IDS.indexOf('architettura') + 0.5) / CHAPTER_IDS.length

for (const project of PROJECTS) {
  test(`${project.slug}'s second layer pointed at overlays its mockup`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize(VIEWPORT)
    await page.goto(`/lavori/${project.slug}`)
    await expect(findBlock(page)).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await scrollToProgress(page, ARCHITECTURE_PROGRESS)
    const chapter = page.locator('#architettura')
    await expect(chapter).toHaveAttribute('data-active', 'true')
    // Not a real hover: the Block would lean toward the pointer.
    const row = chapter.getByRole('listitem').nth(1)
    await row.dispatchEvent('mouseover')
    await expect(row).toHaveAttribute('data-active', 'true')
    await expectToOverlayMockup({
      page,
      browser,
      label: `${project.slug}-layer`,
      mockup: {
        name: 'ProgettoView',
        progress: ARCHITECTURE_PROGRESS,
        props: { slug: project.slug },
        state: { layer: 1 },
        rewrite: rewriteMockupSource,
        prepare: applyProjectDifferences,
      },
      masks: [HEADER_MASK],
    })
  })
}

// The large screens (block 9): leco's opening, the header masked in rem
// (`large-screens-header.spec.ts` measures where it stands).
test('leco on a large screen overlays LecoGrande', async ({
  page,
  browser,
}) => {
  await page.setViewportSize(LARGE_VIEWPORT)
  await page.goto('/lavori/leco')
  await expect(findBlock(page)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('#apertura')).toHaveAttribute('data-active', 'true')
  await expectToOverlayMockup({
    page,
    browser,
    label: 'leco-grande',
    mockup: {
      name: 'LecoGrande',
      props: { slug: 'leco' },
      rewrite: rewriteMockupSource,
      prepare: applyProjectDifferences,
    },
    masks: [await readHeaderMask(page)],
  })
})
