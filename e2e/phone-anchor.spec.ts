import { expect, type Page, test } from '@playwright/test'

import { PHONE } from './visual/phone-board'

test.use(PHONE)

/**
 * The phone's header on the mobile boards (HomeMobile): `--spacing-3` above
 * and below a 44px row, and a 1px line under it.
 */
const BOARD_HEADER_HEIGHT_PX = 12 + 44 + 12 + 1

const ANCHORS = [
  { path: '/#lavori', id: 'lavori' },
  { path: '/percorso#madisoft', id: 'madisoft' },
  { path: '/lavori/sdk#architettura', id: 'architettura' },
]

async function readChapterTop(page: Page, id: string) {
  return page
    .locator(`#${id}`)
    .evaluate((section) => section.getBoundingClientRect().top)
}

for (const { path, id } of ANCHORS) {
  test(`${path}: before the scripts the chapter lands just below the header`, async ({
    page,
  }) => {
    await page.route(/\.js(\?|$)/, (route) => route.abort())
    await page.goto(path)
    expect(await readChapterTop(page, id)).toBeCloseTo(
      BOARD_HEADER_HEIGHT_PX,
      0,
    )
  })

  test(`${path}: once the scripts run the chapter is still just below the header`, async ({
    page,
  }) => {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    expect(await readChapterTop(page, id)).toBeCloseTo(
      BOARD_HEADER_HEIGHT_PX,
      0,
    )
  })
}
