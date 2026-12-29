import { expect, type Page, test } from '@playwright/test'

import { FREEZE_MOTION_CSS } from './visual/mockup-page'

// The lowest immersive window (ADR 0008): a project page's column keeps
// its longest text clear of the window's foot. LECO's opening is the
// longest in Italian; in English its source line ("as of …") is longer.
const LOWEST_IMMERSIVE = { width: 1366, height: 640 }
const ROOM_UNDER_TEXT_PX = 8

/** The bottom of the lowest line of text in the column being read. */
function readLowestLine(page: Page) {
  return page.evaluate(() => {
    const section = document.querySelector('section[data-active="true"]')
    const lines = Array.from(section?.querySelectorAll('*') ?? []).flatMap(
      (element) =>
        Array.from(element.childNodes).flatMap((node) => {
          if (
            node.nodeType !== Node.TEXT_NODE ||
            (node.textContent ?? '').trim() === '' ||
            !element.checkVisibility({ visibilityProperty: true })
          ) {
            return []
          }
          const range = document.createRange()
          range.selectNodeContents(node)
          return Array.from(range.getClientRects(), ({ bottom }) => bottom)
        }),
    )
    return {
      measuredLines: lines.length,
      lowest: Math.max(...lines),
      foot: window.innerHeight,
    }
  })
}

for (const path of ['/lavori/leco#apertura', '/en/lavori/leco#apertura']) {
  test(`${path} at 1366×640: the column's last line stays ${String(ROOM_UNDER_TEXT_PX)}px above the foot`, async ({
    page,
  }) => {
    await page.setViewportSize(LOWEST_IMMERSIVE)
    await page.goto(path)
    // The drive has the Block, in any language.
    await expect(page.locator('[data-driven]').first()).toBeAttached()
    await page.addStyleTag({ content: FREEZE_MOTION_CSS })
    await page.evaluate(() => document.fonts.ready)
    const { measuredLines, lowest, foot } = await readLowestLine(page)
    expect(measuredLines).toBeGreaterThan(0)
    expect(lowest).toBeLessThanOrEqual(foot - ROOM_UNDER_TEXT_PX)
  })
}
