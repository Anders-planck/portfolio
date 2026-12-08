import { expect, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import {
  ALLOWED_DELTAS,
  ALLOWED_MISSING,
  findUnexpectedDeltas,
  LINE_BOX_DELTA,
  readLeaves,
} from './visual/element-checks'
import { readLiveCopy, scrollToProgress, syncCopy } from './visual/home-frame'
import { FREEZE_MOTION_CSS, openMockupFrame } from './visual/mockup-page'

/**
 * Home against its mockup, line by line, at 1440×900: every line of text
 * the mockup shows has the same font size, weight, line height and colour on
 * the live page, and its box within two pixels (the header nav, the CTAs and
 * the contact links included). What differs on purpose is in the allow-list
 * (`visual/element-checks.ts`), each with the PLAN resolution that decides it.
 */
const VIEWPORT = { width: 1440, height: 900 }

const PROGRESSES = [
  { name: 'hero', progress: 0.07 },
  { name: 'discipline', progress: 0.24 },
  { name: 'lavori', progress: 0.43 },
  { name: 'ai', progress: 0.61 },
  { name: 'percorso', progress: 0.77 },
  { name: 'contatti', progress: 0.92 },
] as const

test('every allowed delta names the resolution that decides it', () => {
  for (const delta of [...ALLOWED_DELTAS, ...ALLOWED_MISSING, LINE_BOX_DELTA]) {
    expect(Number.isInteger(delta.resolution)).toBe(true)
    expect(delta.resolution).toBeGreaterThanOrEqual(1)
    expect(delta.resolution).toBeLessThanOrEqual(22)
  }
})

for (const chapter of PROGRESSES) {
  test(`Home at ${chapter.name} keeps its mockup's type and boxes`, async ({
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
    const live = await readLeaves(page)

    const { baseURL } = test.info().project.use
    const context = await browser.newContext({
      viewport: VIEWPORT,
      ...(baseURL !== undefined && { baseURL }),
    })
    const mockupPage = await context.newPage()
    await openMockupFrame(mockupPage, 'Home', chapter.progress)
    expect(await syncCopy(mockupPage, copy)).toEqual([])
    const mockup = await readLeaves(mockupPage)
    await context.close()

    expect(findUnexpectedDeltas(mockup, live)).toEqual([])
  })
}
