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

/** Opens the list of notes; `hold` keeps back every answer from Convex. */
async function openNotes(page: Page) {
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
  return {
    hold: () => {
      isHeld = true
    },
    letThrough: () => {
      isHeld = false
      held.splice(0).forEach((deliver) => {
        deliver()
      })
    },
  }
}

/**
 * The footer has the same links on a phone and on a desktop; the header's are
 * in reach wherever the page is.
 */
const clickPercorso = (
  page: Page,
  from: 'contentinfo' | 'banner' = 'contentinfo',
) => page.getByRole(from).getByRole('link', { name: 'Percorso' }).click()

/**
 * Goes from the list of notes, `fromTop` down it, to a Percorso that does not
 * come until the returned function lets it, and stops at the wait.
 */
async function openSlowPercorso(page: Page, fromTop?: number) {
  const { hold, letThrough } = await openNotes(page)
  hold()
  if (fromTop !== undefined) {
    await page.evaluate((top) => {
      window.scrollTo(0, top)
    }, fromTop)
  }
  await clickPercorso(page, fromTop === undefined ? 'contentinfo' : 'banner')
  await expect(
    page.getByRole('status').filter({ hasText: WAITING }),
  ).toBeVisible()
  return letThrough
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

test('the wait is said only after a second, not at once', async ({ page }) => {
  await page.clock.install()
  const { hold } = await openNotes(page)
  hold()
  await page.clock.pauseAt(Date.now() + 60_000)
  await clickPercorso(page)
  await expect(page).toHaveURL(/\/percorso$/)
  await page.clock.runFor(900)
  await expect(page.getByText(WAITING)).toHaveCount(0)
  await page.clock.runFor(200)
  await expect(page.getByText(WAITING)).toHaveCount(1)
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
