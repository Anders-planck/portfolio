import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'

/**
 * The mockup's movement besides the Block: the opening's text drifts against
 * the pointer (`textT`), "Scrivimi" leans to it (`magT`, `magInnerT`), and
 * the ring, the faces and the chapter index keep its timings and offsets.
 */
test.use({ viewport: { width: 1440, height: 900 } })

const readTransform = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => (element as HTMLElement).style.transform)

async function openHome(page: Page) {
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  await waitForStillness(page)
}

const HERO_TEXT = 'section#hero [class*="immersive:absolute"]'

test("the opening's text drifts against the pointer", async ({ page }) => {
  await openHome(page)
  await page.mouse.move(1430, 890)
  await expect
    .poll(() => readTransform(page, HERO_TEXT))
    .toMatch(/^translate\(-9\.\d+px, -5\.\d+px\)$/)
})

test('"Scrivimi" leans to the pointer, its label a little further', async ({
  page,
}) => {
  await openHome(page)
  await scrollToProgress(page, 0.92)
  const button = page.getByRole('link', { name: 'Scrivimi' })
  await expect(button).toBeInViewport()
  const box = await button.boundingBox()
  await page.mouse.move(
    (box?.x ?? 0) + (box?.width ?? 0) + 40,
    (box?.y ?? 0) + (box?.height ?? 0) / 2,
  )
  await expect
    .poll(() => readTransform(page, 'a[href^="mailto:"]:has-text("Scrivimi")'))
    .toMatch(/^translate\(\d/)
  expect(await readTransform(page, '[data-magnet-label]')).toMatch(
    /^translate\(\d/,
  )
})

test('the ring, the faces and the index keep the mockup timings', async ({
  page,
}) => {
  await openHome(page)
  await page.mouse.move(300, 700)
  const ring = page.locator('[data-cursor-ring]')
  await expect(ring).toHaveCSS('transition-duration', '0.175s')
  const label = ring.locator('span')
  await expect(label).toHaveCSS('font-size', '12.8px')
  await expect(label).toHaveCSS('font-weight', '700')
  await expect(
    findBlock(page).getByRole('button').first().locator('xpath=..'),
  ).toHaveCSS('transition-duration', '0.55s, 0.41s')
  const firstStep = page
    .getByRole('navigation', { name: 'Capitoli' })
    .getByRole('button')
    .first()
  // Reached by keyboard, so the focus ring shows.
  await firstStep.focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(firstStep).toHaveCSS('outline-offset', '3px')
})

test('the ring fills with the accent while the Block is dragged', async ({
  page,
}) => {
  await openHome(page)
  const box = await findBlock(page).boundingBox()
  const left = (box?.x ?? 0) + (box?.width ?? 0) / 2
  const top = (box?.y ?? 0) + (box?.height ?? 0) / 2
  await page.mouse.move(left - 4, top)
  await page.mouse.move(left, top)
  const ring = page.locator('[data-cursor-ring]')
  const accent = await ring.evaluate(
    (element) => getComputedStyle(element).borderTopColor,
  )
  await page.mouse.down()
  await page.mouse.move(left + 60, top + 4, { steps: 6 })
  await expect(ring).toHaveCSS('background-color', accent)
  await page.mouse.up()
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('nothing drifts or leans', async ({ page }) => {
    await page.goto('/')
    const button = page.getByRole('link', { name: 'Scrivimi' })
    // Retried: without the Block there is no sign of hydration, and a node
    // found before it is replaced by it (under load, mid-scroll).
    await expect(async () => {
      await button.scrollIntoViewIfNeeded({ timeout: 1000 })
      await button.hover({ timeout: 1000 })
    }).toPass()
    for (const selector of [
      'a[href^="mailto:"]:has-text("Scrivimi")',
      '[data-magnet-label]',
    ]) {
      expect(await readTransform(page, selector)).toBe('')
    }
    await expect(page.locator('section#hero [style*="translate"]')).toHaveCount(
      0,
    )
  })
})
