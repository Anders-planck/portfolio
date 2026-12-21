import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { scrollToProgress } from './visual/home-frame'
import { openMockupFrame } from './visual/mockup-page'

/**
 * The chapter navigation under the Block (resolution 3), at 1440×900 and on a
 * short screen (resolution 7), once the scroll has settled. Where the mockup
 * draws its dial (hero, contatti) the control sits exactly where the dial is,
 * meeting the Block's lower corner as it does. Elsewhere the mockup has none,
 * and the control covers no face, cap, slab, bottom bar or hint.
 */
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
]

/** The chapters where the mockup draws its dial: hero and contatti. */
const MOCKUP_DIAL_PROGRESSES = [0.07, 0.92, 1]

/** The others, in their middle and near their end, where the Block is furthest apart. */
const CLEAR_PROGRESSES = [
  0.15, 0.17, 0.24, 0.33, 0.43, 0.53, 0.61, 0.7, 0.77, 0.85,
]

const TOLERANCE_PX = 2

async function openHomeAt(
  page: Page,
  viewport: { width: number; height: number },
) {
  await page.setViewportSize(viewport)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
}

/**
 * The mockup is drawn for 1440×900; on another screen its stage takes that
 * screen's size, so the Block stays centred with the dial under it.
 */
async function readMockupDial(
  page: Page,
  progress: number,
  viewport: { width: number; height: number },
) {
  await openMockupFrame(page, 'Home', progress)
  await page.evaluate(({ width, height }) => {
    for (const element of document.querySelectorAll<HTMLElement>('[style]')) {
      if (element.style.width === '1440px') {
        element.style.width = `${String(width)}px`
      }
      if (element.style.height === '900px') {
        element.style.height = `${String(height)}px`
      }
    }
  }, viewport)
  return page.getByRole('group', { name: 'Ruota il blocco' }).boundingBox()
}

/** The boxes the dial crosses, once nothing has moved for a frame or two. */
function readCovered(page: Page) {
  return page.evaluate(() => {
    const dial = document.querySelector('[aria-label="Capitolo"]')
    if (dial === null) {
      return ['no dial']
    }
    const dialBox = dial.getBoundingClientRect()
    const parts = Array.from(
      document.querySelectorAll('[aria-label="Blocco"] *'),
    ).filter(
      (element) =>
        getComputedStyle(element).backgroundColor !== 'rgba(0, 0, 0, 0)' &&
        element.getBoundingClientRect().width > 20,
    )
    const foot = Array.from(
      document.querySelectorAll('[data-stage-bar], [data-slab-hint]'),
    )
    return [...parts, ...foot]
      .filter((element) => element.checkVisibility({ opacityProperty: true }))
      .map((element) => element.getBoundingClientRect())
      .filter(
        (box) =>
          box.left < dialBox.right &&
          box.right > dialBox.left &&
          box.top < dialBox.bottom &&
          box.bottom > dialBox.top,
      )
      .map((box) => `${String(box.top)}-${String(box.bottom)}`)
  })
}

/** Waits until the Block, the dial and their transitions have stopped. */
async function waitForStillness(page: Page) {
  await page.waitForFunction(() => {
    const isMoving = document
      .getAnimations()
      .some((animation) => animation.playState === 'running')
    return !isMoving
  })
  let previous = ''
  await expect
    .poll(async () => {
      const current = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            '[aria-label="Capitolo"], [aria-label="Blocco"] *',
          ),
        )
          .map((element) => JSON.stringify(element.getBoundingClientRect()))
          .join(),
      )
      const isStill = current === previous
      previous = current
      return isStill
    })
    .toBe(true)
}

for (const viewport of VIEWPORTS) {
  const size = `${String(viewport.width)}×${String(viewport.height)}`

  test(`the dial covers nothing at ${size}`, async ({ page }) => {
    await openHomeAt(page, viewport)
    for (const progress of CLEAR_PROGRESSES) {
      await scrollToProgress(page, progress)
      await waitForStillness(page)
      expect(await readCovered(page), `progress ${String(progress)}`).toEqual(
        [],
      )
    }
  })

  test(`the dial sits where the mockup's is at ${size}`, async ({
    page,
    browser,
  }) => {
    await openHomeAt(page, viewport)
    const { baseURL } = test.info().project.use
    const context = await browser.newContext({
      viewport,
      ...(baseURL !== undefined && { baseURL }),
    })
    for (const progress of MOCKUP_DIAL_PROGRESSES) {
      await scrollToProgress(page, progress)
      await waitForStillness(page)
      const live = await page
        .getByRole('group', { name: 'Capitolo' })
        .boundingBox()
      const mockupPage = await context.newPage()
      const mockup = await readMockupDial(mockupPage, progress, viewport)
      await mockupPage.close()
      for (const side of ['x', 'y', 'width', 'height'] as const) {
        expect(
          Math.abs((live?.[side] ?? Number.NaN) - (mockup?.[side] ?? 0)),
          `progress ${String(progress)}: ${side}`,
        ).toBeLessThanOrEqual(TOLERANCE_PX)
      }
    }
    await context.close()
  })
}
