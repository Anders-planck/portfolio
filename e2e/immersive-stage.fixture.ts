import { expect, type Page } from '@playwright/test'

/** The engine demo page (ticket 07), Italian. */
export const DEMO_PATH = '/demo'
export const WIDE = { width: 1280, height: 720 }
export const NARROW = { width: 390, height: 844 }

/** The Block: present only in the immersive layout, once hydrated. */
export function findBlock(page: Page) {
  return page.getByRole('group', { name: 'Blocco' })
}

/** The face button of the Block marked as the one at the front. */
export function findFrontFace(page: Page) {
  return findBlock(page).locator('[aria-current="true"]')
}

/** The centre of the Block on screen; fails the test if it is not there. */
export async function readBlockCentre(page: Page) {
  const box = await findBlock(page).boundingBox()
  if (box === null) {
    throw new Error('the Block is not on screen')
  }
  return { left: box.x + box.width / 2, top: box.y + box.height / 2 }
}

export function findChapterIndex(page: Page) {
  return page.getByRole('navigation', { name: 'Capitoli' })
}

/** The box the chapter index fades with, over the gallery. */
export function findChapterIndexFrame(page: Page) {
  return findChapterIndex(page).locator('xpath=..')
}

/**
 * The active chapter as the ‹ › control shows it ("n / N · name"), not the
 * hidden announcement beside it, which names the chapter asked for at once.
 */
export function findChapterPosition(page: Page) {
  return page
    .getByRole('group', { name: 'Capitolo' })
    .locator(':scope > :not(button):not([aria-live])')
}

/** The step of the chapter index marked as the chapter on screen. */
export function findActiveStep(page: Page) {
  return findChapterIndex(page).locator('[aria-current="step"]')
}

/** Opens the demo at 1280×720 and waits for the immersive layout. */
export async function openImmersiveDemo(page: Page, path = DEMO_PATH) {
  await page.setViewportSize(WIDE)
  await page.goto(path)
  await expect(findBlock(page)).toBeVisible()
}
