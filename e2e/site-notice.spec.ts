import { type Browser, expect, type Page, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'
import {
  expectToOverlayMockup,
  LARGE_VIEWPORT,
  readRootFontSizePx,
  VIEWPORT,
} from './visual/page-fidelity'
import { openFromHeader, PHONE, waitForHeaderMenus } from './visual/phone-board'

const readShownGestures = (page: Page) =>
  page
    .locator('[data-ritratto]:visible')
    .evaluateAll((portraits) =>
      portraits.map((portrait) => portrait.getAttribute('data-ritratto')),
    )

/** The notice as shown: Home has it both standing and in a card. */
const findNotice = (page: Page, words: string) =>
  page.getByText(words).filter({ visible: true })

/** Opens a page and waits until it listens to the browser. */
async function openPage(page: Page, path: string) {
  await page.goto(path)
  await waitForHeaderMenus(page)
}

test('without a network the portrait says so in the place of the page’s, until it is closed or back', async ({
  page,
  context,
}) => {
  const failedStrips: string[] = []
  page.on('requestfailed', (request) => {
    if (request.url().includes('/ritratto/')) {
      failedStrips.push(request.url())
    }
  })
  const offlineStrip = page.waitForResponse('**/ritratto/a-rete.webp')
  await openPage(page, '/')
  await (await offlineStrip).finished()
  const notice = findNotice(page, 'Sei senza rete.')
  await context.setOffline(true)
  await expect(notice).toBeVisible()
  expect(await readShownGestures(page)).toEqual(['rete'])
  // Its strip came while there was a network.
  expect(failedStrips).toEqual([])

  await context.setOffline(false)
  await expect(notice).toHaveCount(0)
  expect(await readShownGestures(page)).toEqual(['lavora'])

  await context.setOffline(true)
  await expect(notice).toBeVisible()
  // At the end of its entrance the page measures the room for its portrait.
  await waitForEntrances(page)
  await page.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(notice).toHaveCount(0)
  expect(await readShownGestures(page)).toEqual(['lavora'])
})

test('a change of language is greeted in the new one, for a moment', async ({
  page,
}) => {
  await page.clock.install()
  await openPage(page, '/')
  await openFromHeader(page, /^Lingua:/)
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
  const greeting = findNotice(page, 'Hallo! Die Seite ist jetzt auf Deutsch.')
  await expect(greeting).toBeVisible()
  expect(await readShownGestures(page)).toEqual(['lingua'])
  await page.clock.fastForward(8000)
  await expect(greeting).toHaveCount(0)
})

test('after a still minute the portrait dozes off, and wakes at the first move, once', async ({
  page,
}) => {
  await page.clock.install()
  await openPage(page, '/')
  await page.mouse.move(300, 300)
  await page.clock.fastForward(61_000)
  await expect(
    findNotice(page, 'Se ti fermi tu, mi fermo anch’io.'),
  ).toBeVisible()
  expect(await readShownGestures(page)).toEqual(['ferma'])

  await page.mouse.move(320, 320)
  await expect(findNotice(page, 'Eccomi, ci sono.')).toBeVisible()
  expect(await readShownGestures(page)).toEqual(['sveglio'])
  await page.clock.fastForward(4000)
  await expect(page.locator('[data-site-notice]')).toHaveCount(0)

  await page.clock.fastForward(61_000)
  await expect(page.locator('[data-site-notice]')).toHaveCount(0)
})

/**
 * The offline notice alone on white against the component Avviso, placed as
 * the boards AvvisoRete* place it. Their frames do not draw the portrait: it
 * is left out here and measured below.
 */
async function expectNoticeToOverlayBoard({
  page,
  browser,
  label,
  isPhone = false,
}: {
  page: Page
  browser: Browser
  label: string
  isPhone?: boolean
}) {
  await page.addStyleTag({
    content: `html, body { background: #fff !important }
      body * { visibility: hidden }
      [data-site-notice], [data-site-notice] * { visibility: visible }
      [data-site-notice] [data-ritratto] { visibility: hidden; width: 0 !important }`,
  })
  const rootFontSizePx = await readRootFontSizePx(page)
  await expectToOverlayMockup({
    page,
    browser,
    label,
    mockup: {
      name: 'Avviso',
      // The boards' sandbox has no clock; the idle notice alone reads it.
      rewrite: (source) => source.replaceAll('performance.now()', '0'),
      props: { quale: 'rete', telefono: isPhone },
      prepare: (mockup) =>
        mockup
          .locator('p[role="status"]')
          .first()
          .evaluate(
            (words, place) => {
              document.documentElement.style.fontSize = `${String(place.rootFontSizePx)}px`
              const notice = words.closest('[style*="font-family"]')
              notice?.setAttribute(
                'style',
                `${notice.getAttribute('style') ?? ''}; position: absolute; ${place.inset}`,
              )
            },
            {
              rootFontSizePx,
              inset: isPhone
                ? 'left: 16px; right: 16px; bottom: 16px'
                : 'left: max(6rem, calc(50% - 39rem)); bottom: 0',
            },
          ),
    },
  })
}

for (const [label, viewport] of [
  ['AvvisoRete', VIEWPORT],
  ['AvvisoReteGrande', LARGE_VIEWPORT],
] as const) {
  test(`the notice overlays ${label}, its portrait on the window’s edge`, async ({
    page,
    context,
    browser,
  }) => {
    await page.setViewportSize(viewport)
    await openPage(page, '/')
    await context.setOffline(true)
    const portrait = page.locator('[data-ritratto="rete"]:visible')
    await expect(portrait).toBeVisible()
    const rem = await readRootFontSizePx(page)
    const box = await portrait.boundingBox()
    // 17rem high at the frame's left, as the board places it.
    expect(box?.height).toBeCloseTo(17 * rem, 0)
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(viewport.height, 0)
    expect(box?.x).toBeCloseTo(
      Math.max(6 * rem, viewport.width / 2 - 39 * rem),
      0,
    )
    await context.setOffline(false)
    await context.setOffline(true)
    await expectNoticeToOverlayBoard({ page, browser, label })
  })
}

test.describe('on a phone', () => {
  test.use(PHONE)

  test('the notice is the card of AvvisoReteMobile', async ({
    page,
    context,
    browser,
  }) => {
    await openPage(page, '/')
    await context.setOffline(true)
    await expect(page.locator('[data-ritratto="rete"]:visible')).toBeVisible()
    await expectNoticeToOverlayBoard({
      page,
      browser,
      label: 'AvvisoReteMobile',
      isPhone: true,
    })
  })
})
