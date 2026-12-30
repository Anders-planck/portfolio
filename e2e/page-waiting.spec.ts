import { expect, type Page, test } from '@playwright/test'

import {
  expectToOverlayMockup,
  LARGE_VIEWPORT,
  readHeaderMask,
  readPortraitMasks,
  VIEWPORT,
} from './visual/page-fidelity'
import {
  expectToOverlayBoard,
  PHONE,
  waitForHeaderMenus,
} from './visual/phone-board'

const WAITING = 'Un attimo, sta arrivando.'

/**
 * Opens the list of notes, goes `fromTop` down it, then Percorso with every answer from Convex held
 * back until the returned function lets them through, and stops at the wait.
 */
async function openSlowPercorso(page: Page, fromTop?: number) {
  let isHeld = false
  const held: (() => void)[] = []
  await page.routeWebSocket(/\/api\/.*sync/, (socket) => {
    const server = socket.connectToServer()
    socket.onMessage((message) => {
      server.send(message)
    })
    server.onMessage((message) => {
      const deliver = () => {
        socket.send(message)
      }
      if (isHeld) {
        held.push(deliver)
      } else {
        deliver()
      }
    })
  })
  await page.goto('/note')
  await waitForHeaderMenus(page)
  isHeld = true
  if (fromTop !== undefined) {
    await page.evaluate((top) => {
      window.scrollTo(0, top)
    }, fromTop)
  }
  // The footer has the same links on a phone and on a desktop; the header's
  // are in reach wherever the page is.
  await page
    .getByRole(fromTop === undefined ? 'contentinfo' : 'banner')
    .getByRole('link', { name: 'Percorso' })
    .click()
  await expect(
    page.getByRole('status').filter({ hasText: WAITING }),
  ).toBeVisible()
  return () => {
    isHeld = false
    held.splice(0).forEach((deliver) => {
      deliver()
    })
  }
}

test('a page that takes more than a second says so, then shows up', async ({
  page,
}) => {
  const letThrough = await openSlowPercorso(page)
  const waiting = page.getByRole('status').filter({ hasText: WAITING })
  await expect(page.locator('[data-ritratto="attesa"]:visible')).toHaveCount(1)
  // From its top, though the link was at the foot of the page before.
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  letThrough()
  await expect(waiting).toBeHidden()
  await expect(page).toHaveURL(/\/percorso$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('who goes back while waiting finds the page where they left it', async ({
  page,
}) => {
  // Low enough for the list of notes to scroll.
  await page.setViewportSize({ width: 1440, height: 400 })
  const letThrough = await openSlowPercorso(page, 60)
  await page.goBack()
  letThrough()
  await expect(page.getByText(WAITING)).toHaveCount(0)
  await expect(page).toHaveURL(/\/note$/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(60)
})

test('a page that comes at once never says it is on its way', async ({
  page,
}) => {
  await page.goto('/note')
  await waitForHeaderMenus(page)
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Percorso' })
    .click()
  await expect(page).toHaveURL(/\/percorso$/)
  await expect(page.getByText(WAITING)).toHaveCount(0)
})

for (const [board, viewport] of [
  ['Attesa', VIEWPORT],
  ['AttesaGrande', LARGE_VIEWPORT],
] as const) {
  test(`the wait overlays ${board}`, async ({ page, browser }) => {
    await page.setViewportSize(viewport)
    await openSlowPercorso(page)
    // The cursor's ring goes under the header's mask.
    await page.mouse.move(700, 10)
    await expectToOverlayMockup({
      page,
      browser,
      label: board,
      mockup: { name: board, state: { open: false } },
      masks: [await readHeaderMask(page), ...(await readPortraitMasks(page))],
    })
  })
}

test.describe('on a phone', () => {
  test.use(PHONE)

  test('the wait overlays AttesaMobile', async ({ page, browser }) => {
    await openSlowPercorso(page)
    await expectToOverlayBoard({
      page,
      browser,
      label: 'attesa',
      board: 'AttesaMobile',
    })
  })
})
