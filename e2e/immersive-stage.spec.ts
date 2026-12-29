import { expect, type Page, test } from '@playwright/test'

import {
  DEMO_PATH,
  findActiveStep,
  findChapterIndex,
  findChapterPosition,
  openImmersiveDemo,
  WIDE,
} from './immersive-stage.fixture'

// The ‹ › flake (Giro 5) passed on its retry, which is all the suite traces:
// keep the trace of a first run that fails. Only the demo is on screen.
test.use({ trace: 'retain-on-first-failure' })

/**
 * Resolves once the next scroll has ended, or after 1.5s if none ends: start
 * it before what scrolls, so the scrollend is not missed.
 */
function waitForScrollEnd(page: Page) {
  return page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        window.addEventListener(
          'scrollend',
          () => {
            resolve()
          },
          { once: true },
        )
        setTimeout(resolve, 1500)
      }),
  )
}

/**
 * Presses `key` and waits until the scroll it starts has ended: Chrome
 * animates keyboard scrolling, and a key pressed meanwhile can be lost.
 */
async function pressAndSettle(page: Page, key: string) {
  const settled = waitForScrollEnd(page)
  await page.keyboard.press(key)
  await settled
}

test('Page Down, Space and the arrows move through chapters without a click', async ({
  page,
}) => {
  await openImmersiveDemo(page)
  await expect(findActiveStep(page)).toContainText('Apertura')

  await pressAndSettle(page, 'PageDown')
  await pressAndSettle(page, 'PageDown')
  await expect(findActiveStep(page)).not.toContainText('Apertura')

  await pressAndSettle(page, 'Space')
  await pressAndSettle(page, 'ArrowDown')
  await expect(findActiveStep(page)).toContainText('Puntatore')

  await pressAndSettle(page, 'End')
  await expect(findActiveStep(page)).toContainText('Impaginazione')
  // The last chapter keeps a viewport of its own after its range, and what
  // a page is differs by platform: two pages up land in one of the chapters
  // before it, never in it.
  await pressAndSettle(page, 'PageUp')
  await pressAndSettle(page, 'PageUp')
  await expect(findActiveStep(page)).toContainText(/Ancore|Puntatore/)
})

test('the chapter index goes to a chapter and puts its anchor in the address', async ({
  page,
}) => {
  await openImmersiveDemo(page)
  await findChapterIndex(page)
    .getByRole('button', { name: /Puntatore/ })
    .click()
  await expect(findActiveStep(page)).toContainText('Puntatore')
  await expect(page).toHaveURL(/#puntatore$/)
  await expect(
    page.getByRole('heading', { name: 'Il blocco segue il puntatore' }),
  ).toBeInViewport()
})

test('the chapter navigation shares the eyebrow numbers and steps both ways', async ({
  page,
}) => {
  await openImmersiveDemo(page)
  const navigation = page.getByRole('group', { name: 'Capitolo' })
  const position = findChapterPosition(page)
  await expect(position).toHaveText('00 / 04 · Apertura')

  await navigation.getByRole('button', { name: 'Capitolo successivo' }).click()
  await expect(position).toHaveText('01 / 04 · Scorrimento')
  await expect(page.getByText('01 / Scorrimento')).toBeInViewport()

  await navigation.getByRole('button', { name: 'Capitolo precedente' }).click()
  await expect(position).toHaveText('00 / 04 · Apertura')
})

test('back pressed while the scroll to the next chapter is under way returns to the first', async ({
  page,
}) => {
  await openImmersiveDemo(page)
  const navigation = page.getByRole('group', { name: 'Capitolo' })
  const position = findChapterPosition(page)

  await navigation.getByRole('button', { name: 'Capitolo successivo' }).click()
  // Chapter 01 becomes active before the scroll reaches its middle.
  await expect(position).toHaveText('01 / 04 · Scorrimento')
  await navigation.getByRole('button', { name: 'Capitolo precedente' }).click()

  await expect(page).toHaveURL(/#apertura$/)
  await expect(position).toHaveText('00 / 04 · Apertura')
})

test('a window made shorter while the scroll is under way still lands on the chapter asked for', async ({
  page,
}) => {
  await openImmersiveDemo(page)
  const navigation = page.getByRole('group', { name: 'Capitolo' })
  const scrollEnded = waitForScrollEnd(page)

  await navigation.getByRole('button', { name: 'Capitolo successivo' }).click()
  // The Stage is as long as its chapters in viewports: it shrinks too. 640px
  // is the lowest immersive window (ADR 0008).
  await page.setViewportSize({ width: WIDE.width, height: 640 })
  await scrollEnded

  await expect(findChapterPosition(page)).toHaveText('01 / 04 · Scorrimento')
})

test('a #chapter link opens the page on that chapter', async ({ page }) => {
  await openImmersiveDemo(page, `${DEMO_PATH}#ancore`)
  await expect(findActiveStep(page)).toContainText('Ancore')
  await expect(
    page.getByRole('heading', { name: 'Ogni capitolo ha un indirizzo' }),
  ).toBeInViewport()
})

test('Back returns to the same scroll position and chapter', async ({
  page,
}) => {
  await openImmersiveDemo(page)
  await page.mouse.wheel(0, 2000)
  await expect(findActiveStep(page)).not.toContainText('Apertura')
  const scrollY = await page.evaluate(() => window.scrollY)
  const activeChapter = await findActiveStep(page).textContent()

  await page.getByRole('banner').getByRole('link', { name: 'Lavori' }).click()
  await expect(page).not.toHaveURL(/\/demo/)
  await page.goBack()

  await expect(findActiveStep(page)).toHaveText(activeChapter ?? '')
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeCloseTo(scrollY, -1)
})

test('the demo is kept out of search results', async ({ page }) => {
  await page.goto(DEMO_PATH)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex',
  )
})
