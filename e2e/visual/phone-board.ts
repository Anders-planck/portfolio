import { writeFile } from 'node:fs/promises'

import { type Browser, expect, type Page, test } from '@playwright/test'

import { waitForEntrances } from '../stillness.fixture'
import { FREEZE_MOTION_CSS, openMockupFrame } from './mockup-page'
import { expectFramesToOverlay } from './page-fidelity'

/** The boards' phone: 390px wide, touch, so `(pointer: coarse)` holds. */
export const PHONE = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  // Entrances wait for the scroll; the comparisons read the settled page.
  contextOptions: { reducedMotion: 'reduce' as const },
}

/** Where the page ends: the footer, which the boards do not draw (decided). */
async function readFooterTop(page: Page) {
  const box = await page.getByRole('contentinfo').boundingBox()
  return Math.round((box?.y ?? 0) + (await page.evaluate(() => window.scrollY)))
}

/**
 * A page against its mobile board, the whole length of it (or the first
 * screen, for an open menu), with the desktop's margin. The live page is cut
 * where its footer starts, so the two must also be equally long.
 */
export async function expectToOverlayBoard({
  page,
  browser,
  label,
  board,
  props,
  rewrite,
  prepare,
  isFirstScreen = false,
}: {
  page: Page
  browser: Browser
  label: string
  board: string
  props?: Record<string, unknown>
  /** Edits to the board's own source, before it renders. */
  rewrite?: ((source: string) => string) | undefined
  /** Writes into the board what the page says differently, and why. */
  prepare?: ((mockup: Page, live: Page) => Promise<void>) | undefined
  isFirstScreen?: boolean
}) {
  await waitForEntrances(page)
  await page.addStyleTag({ content: FREEZE_MOTION_CSS })
  // The board's portrait is a component its frame does not draw.
  await page.addStyleTag({
    content: '[data-ritratto] { visibility: hidden !important }',
  })
  await page.evaluate(() => document.fonts.ready)
  const { width } = PHONE.viewport
  const liveShot = isFirstScreen
    ? await page.screenshot()
    : await page.screenshot({
        fullPage: true,
        clip: {
          width,
          height: await readFooterTop(page),
          ...(Object.fromEntries([
            ['x', 0],
            ['y', 0],
          ]) as Record<'x' | 'y', number>),
        },
      })
  const { baseURL } = test.info().project.use
  const context = await browser.newContext({
    ...PHONE,
    ...PHONE.contextOptions,
    ...(baseURL !== undefined && { baseURL }),
  })
  const shootMockup = async () => {
    const mockupPage = await context.newPage()
    await openMockupFrame(mockupPage, board, 0, {
      ...(props && { props }),
      ...(rewrite && { rewrite }),
    })
    await prepare?.(mockupPage, page)
    return mockupPage.screenshot({ fullPage: !isFirstScreen })
  }
  const mockupShot = await shootMockup()
  const toSize = (png: Buffer) => [png.readUInt32BE(16), png.readUInt32BE(20)]
  if (String(toSize(liveShot)) !== String(toSize(mockupShot))) {
    await writeFile(test.info().outputPath(`${label}-mockup.png`), mockupShot)
    await writeFile(test.info().outputPath(`${label}-live.png`), liveShot)
  }
  expect(toSize(liveShot), `${label}: page and board size`).toEqual(
    toSize(mockupShot),
  )
  await expectFramesToOverlay({
    context,
    label,
    liveShot,
    mockupShot,
    shootMockup,
    masks: [],
  })
}

/**
 * Waits for the header to hydrate: its closed menus mount only then. A press
 * before then can still open a menu, but Astryx has already dropped its focus.
 */
export async function waitForHeaderMenus(page: Page) {
  await expect(
    page.getByRole('menu', { includeHidden: true }).first(),
  ).toBeAttached()
}

/** Opens a header menu by touch, once the page has hydrated. */
export async function openFromHeader(page: Page, name: string | RegExp) {
  await waitForHeaderMenus(page)
  await page.getByRole('banner').getByRole('button', { name }).click()
  // The menu takes the focus a moment after it shows; until then the button
  // keeps it, and its ring was in the picture (1 full run in 3).
  await expect(page.getByRole('menu')).toBeFocused()
}
