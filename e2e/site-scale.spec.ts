import { expect, test } from '@playwright/test'

import { readRootFontSizePx } from './visual/page-fidelity'

/**
 * The public site grows with the window (block 9, G1): the root font size
 * follows the smaller of width and height, from the browser's own 16px at
 * 1440×900 up to a third more from 2560×1440. The CMS never grows.
 */
for (const { width, height, fontSize } of [
  { width: 390, height: 844, fontSize: 16 },
  { width: 1280, height: 720, fontSize: 16 },
  { width: 1440, height: 900, fontSize: 16 },
  { width: 1920, height: 1080, fontSize: 19.2 },
  { width: 2560, height: 1440, fontSize: 64 / 3 },
  { width: 3440, height: 1440, fontSize: 64 / 3 },
]) {
  test(`the site's root is ${fontSize.toFixed(4)}px at ${String(width)}×${String(height)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/lavori')
    // The boards' 90rem by 56.25rem, divided exactly: 19.2px is 19.2px.
    expect(await readRootFontSizePx(page)).toBeCloseTo(fontSize, 4)
  })
}

test('the CMS stays at 16px at 2560×1440, also reached from the site', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await page.goto('/cms')
  expect(await readRootFontSizePx(page)).toBe(16)

  await page.goto('/')
  expect(await readRootFontSizePx(page)).toBeCloseTo(64 / 3, 4)
  // The router follows the address without a reload, as any link would.
  await page.evaluate(() => {
    Object.defineProperty(window, 'keptAcrossNavigation', { value: true })
    window.history.pushState({}, '', '/cms')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page).toHaveURL(/\/cms$/)
  await expect.poll(() => readRootFontSizePx(page)).toBe(16)
  expect(await page.evaluate(() => 'keptAcrossNavigation' in window)).toBe(true)
})
