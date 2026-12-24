import { expect, type Locator, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { readLiveCopy, scrollToProgress, syncCopy } from './visual/home-frame'
import { FREEZE_MOTION_CSS, openMockupFrame } from './visual/mockup-page'
import { expectFramesToOverlay, VIEWPORT } from './visual/page-fidelity'
import type { MaskedArea } from './visual/pixel-diff'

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
 * The language pill and the CV button, where they are now: the button comes
 * with a published CV and its label, so the pill moves with the data the
 * other specs leave (a fixed box let 4px of the pill through in the full
 * suite). Read just before the shot, like the navigation's.
 */
async function readHeaderEndMask(page: Page): Promise<MaskedArea> {
  const header = page.getByRole('banner')
  const cv = header.getByRole('link', { name: 'CV · PDF' })
  const boxes = await Promise.all([
    readMask(header.getByRole('button', { name: /^Lingua: / })),
    ...((await cv.count()) === 0 ? [] : [readMask(cv)]),
  ])
  const left = Math.min(...boxes.map((box) => box.left))
  const top = Math.min(...boxes.map((box) => box.top))
  const right = Math.max(...boxes.map((box) => box.left + box.width))
  const bottom = Math.max(...boxes.map((box) => box.top + box.height))
  return {
    left: left - NAVIGATION_MARGIN,
    top: top - NAVIGATION_MARGIN,
    width: right - left + NAVIGATION_MARGIN * 2,
    height: bottom - top + NAVIGATION_MARGIN * 2,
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
    const headerEndMask = await readHeaderEndMask(page)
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
      headerEndMask,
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

    await expectFramesToOverlay({
      context,
      label: chapter.name,
      liveShot,
      mockupShot,
      shootMockup,
      masks,
    })
  })
}
