import { writeFile } from 'node:fs/promises'

import { expect, type Locator, type Page, test } from '@playwright/test'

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
 *   chapter only). Where the mockup has its dial only the label and the hint
 *   are masked; elsewhere the whole control.
 * - The header's "Lavori" emphasis (the mockup highlights it on Home), the
 *   language pill and the CV button (not in the mockup) are masked.
 */
const VIEWPORT = { width: 1440, height: 900 }

/**
 * How far above the noise floor (the mockup against a second render of
 * itself) a chapter may sit, as a share of the frame. Chapters measure at
 * most 0.001% on macOS, and square corners alone 0.011-0.027%.
 */
const NOISE_MARGIN = 0.00008

/**
 * Linux only (CI): its rasteriser sets the logo and the header counter a
 * hair differently from the mockup's (0.07% of the frame, nothing else).
 * Their type and boxes are still checked by `home-elements.spec.ts`.
 */
const LINUX_TEXT_MASKS: MaskedArea[] =
  process.platform === 'linux'
    ? [
        { left: 92, top: 30, width: 136, height: 30 },
        { left: 1280, top: 32, width: 68, height: 24 },
      ]
    : []

const HEADER_MASK: MaskedArea = { left: 590, top: 24, width: 260, height: 40 }
const HEADER_END_MASK: MaskedArea = {
  left: 1120,
  top: 16,
  width: 160,
  height: 56,
}
const NAVIGATION_MARGIN = 6

/** `hasDial`: the chapters where the mockup draws its own dial there. */
const CHAPTERS = [
  { name: 'hero', progress: 0.07, hasDial: true },
  { name: 'discipline', progress: 0.24, hasDial: false },
  { name: 'lavori', progress: 0.43, hasDial: false },
  { name: 'ai', progress: 0.61, hasDial: false },
  { name: 'percorso', progress: 0.77, hasDial: false },
  { name: 'contatti', progress: 0.92, hasDial: true },
] as const

async function readMask(target: Locator, margin = 0): Promise<MaskedArea> {
  const box = await target.boundingBox()
  if (box === null) {
    throw new Error('the masked element is not on screen')
  }
  return {
    left: box.x - margin,
    top: box.y - margin,
    width: box.width + margin * 2,
    height: box.height + margin * 2,
  }
}

/**
 * What the chapter navigation hides from the comparison. Where the mockup has
 * no control there, its whole box. Where it has its dial, only the two texts
 * that differ by resolution 3 (label and hint): the box itself is compared.
 */
function readNavigationMasks(page: Page, hasDial: boolean) {
  const group = page.getByRole('group', { name: 'Capitolo' })
  return hasDial
    ? Promise.all([
        readMask(group.getByText(/ \/ \d+ · /)),
        readMask(page.getByText(/scorri per cambiare capitolo/)),
      ])
    : Promise.all([readMask(group, NAVIGATION_MARGIN)])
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
    const navigationMasks = await readNavigationMasks(page, chapter.hasDial)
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
      ...LINUX_TEXT_MASKS,
      ...navigationMasks,
    ]
    if (chapter.hasDial) {
      // The mockup's hint is another sentence, so another width.
      const mockupPage = context.pages().at(-1) ?? page
      masks.push(
        await readMask(
          mockupPage.locator('[aria-label="Ruota il blocco"] + *'),
        ),
      )
    }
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
