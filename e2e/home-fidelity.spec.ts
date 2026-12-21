import { writeFile } from 'node:fs/promises'

import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { readLiveCopy, scrollToProgress, syncCopy } from './visual/home-frame'
import { FREEZE_MOTION_CSS, openMockupFrame } from './visual/mockup-page'
import { diffScreenshots, type MaskedArea } from './visual/pixel-diff'

/**
 * Home against its mockup (`docs/redesign/design/Home.dc.html`), chapter by
 * chapter, at 1440×900: the mockup is rendered at a scroll progress, the
 * live page is scrolled to the same one, and the two screenshots are
 * compared pixel by pixel. Both are frozen (no animation, no transition).
 *
 * What differs on purpose, and is not a drift:
 * - The copy is Convex's (the seed), not the mockup's: the live text is
 *   written into the mockup before it is photographed (`syncCopy`).
 * - The control under the Block is the chapter navigation (PLAN resolution
 *   3, in every chapter), not the mockup's rotation dial (first and last
 *   chapter only): that area is masked.
 * - The header's "Lavori" emphasis (the mockup highlights it on Home), the
 *   language pill and the CV button (not in the mockup) are masked.
 */
const VIEWPORT = { width: 1440, height: 900 }

/**
 * How far above the noise floor (the mockup against a second render of
 * itself) a chapter may sit, as a share of the frame. macOS measures at most
 * 0.004%, and square corners alone 0.011-0.027%, so its margin is tight.
 * Linux (CI) measures 0.10%: its text rasteriser sets the same glyphs a hair
 * differently in the logo, the counter and the 3D slab text. There the
 * corner radii are guarded by `home-computed.spec.ts` alone.
 */
const NOISE_MARGIN = process.platform === 'linux' ? 0.0015 : 0.00008

const HEADER_MASK: MaskedArea = { left: 590, top: 24, width: 260, height: 40 }
const HEADER_END_MASK: MaskedArea = {
  left: 1120,
  top: 16,
  width: 160,
  height: 56,
}
const NAVIGATION_MASK: MaskedArea = {
  left: 780,
  top: 600,
  width: 400,
  height: 100,
}

const NAVIGATION_MARGIN = 6

const CHAPTERS = [
  { name: 'hero', progress: 0.07, masks: [NAVIGATION_MASK] },
  { name: 'discipline', progress: 0.24, masks: [] },
  { name: 'lavori', progress: 0.43, masks: [] },
  { name: 'ai', progress: 0.61, masks: [] },
  { name: 'percorso', progress: 0.77, masks: [] },
  { name: 'contatti', progress: 0.92, masks: [NAVIGATION_MASK] },
] as const

/** Where the chapter navigation is, a little roomier: the mockup has no control there. */
async function readNavigationMask(page: Page): Promise<MaskedArea> {
  const box = await page.getByRole('group', { name: 'Capitolo' }).boundingBox()
  if (box === null) {
    throw new Error('the chapter navigation is not on screen')
  }
  return {
    left: box.x - NAVIGATION_MARGIN,
    top: box.y - NAVIGATION_MARGIN,
    width: box.width + NAVIGATION_MARGIN * 2,
    height: box.height + NAVIGATION_MARGIN * 2,
  }
}

for (const chapter of CHAPTERS) {
  test(`Home at ${chapter.name} overlays its mockup`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize(VIEWPORT)
    await page.goto('/')
    await expect(findBlock(page)).toBeVisible()
    await page.addStyleTag({ content: FREEZE_MOTION_CSS })
    await page.evaluate(() => document.fonts.ready)
    await scrollToProgress(page, chapter.progress)
    await expect(page.locator('section[data-active="true"]')).toBeVisible()
    const copy = await readLiveCopy(page)
    const navigationMask = await readNavigationMask(page)
    const liveShot = await page.screenshot()

    const { baseURL } = test.info().project.use
    const context = await browser.newContext({
      viewport: VIEWPORT,
      ...(baseURL !== undefined && { baseURL }),
    })
    const shootMockup = async () => {
      const mockupPage = await context.newPage()
      await openMockupFrame(mockupPage, 'Home', chapter.progress)
      expect(await syncCopy(mockupPage, copy)).toEqual([])
      return mockupPage.screenshot()
    }
    const mockupShot = await shootMockup()
    const masks = [
      HEADER_MASK,
      HEADER_END_MASK,
      navigationMask,
      ...chapter.masks,
    ]
    const scratchPage = await context.newPage()

    // The noise floor: the mockup against a second render of itself.
    const floor = await diffScreenshots(
      scratchPage,
      mockupShot,
      await shootMockup(),
      masks,
    )
    const diff = await diffScreenshots(scratchPage, mockupShot, liveShot, masks)
    await context.close()

    // The mockup, the live frame and the diff sit in the test's output, for
    // whoever reads the report.
    for (const [suffix, body] of [
      ['mockup', mockupShot],
      ['live', liveShot],
      ['diff', diff.image],
    ] as const) {
      const path = test.info().outputPath(`${chapter.name}-${suffix}.png`)
      await writeFile(path, body)
      await test.info().attach(`${chapter.name}-${suffix}`, {
        path,
        contentType: 'image/png',
      })
    }
    test.info().annotations.push({
      type: 'differing share',
      description: `${chapter.name}: floor ${(floor.ratio * 100).toFixed(3)}%, measured ${(diff.ratio * 100).toFixed(3)}%`,
    })
    expect(diff.ratio).toBeLessThanOrEqual(floor.ratio + NOISE_MARGIN)
  })
}
