import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { scrollToProgress } from './visual/home-frame'

/**
 * The chapter navigation under the Block (resolution 3) covers no face, cap
 * or slab, nor the bottom bar or its hint, in any chapter, at 1440×900 and
 * on a short screen (resolution 7), once the scroll has settled.
 */
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
]

/** The middle and near the end of each chapter, where the Block is furthest apart. */
const PROGRESSES = [
  0.07, 0.15, 0.17, 0.24, 0.33, 0.43, 0.53, 0.61, 0.7, 0.77, 0.85, 0.92, 1,
]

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
  test(`the dial covers nothing at ${String(viewport.width)}×${String(viewport.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await expect(findBlock(page)).toBeVisible()
    for (const progress of PROGRESSES) {
      await scrollToProgress(page, progress)
      await waitForStillness(page)
      expect(await readCovered(page), `progress ${String(progress)}`).toEqual(
        [],
      )
    }
  })
}
