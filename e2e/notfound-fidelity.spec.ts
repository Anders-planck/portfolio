import { expect, type Locator, type Page, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'
import { openMockupFrame, unfreezeMockup } from './visual/mockup-page'
import { expectNoOverlap, readStyles } from './visual/page-checks'
import {
  expectToOverlayMockup,
  HEADER_MASK,
  LARGE_VIEWPORT,
  readHeaderMask,
  VIEWPORT,
} from './visual/page-fidelity'

const PATH = '/questa-pagina-non-esiste'

/** The mockup's portrait is a component its frame does not draw. */
async function readPortraitMask(page: Page) {
  const box = await page
    .locator('[data-ritratto]')
    .filter({ visible: true })
    .boundingBox()
  if (box === null) {
    throw new Error('the portrait is not on screen')
  }
  return { left: box.x, top: box.y, width: box.width, height: box.height }
}

/**
 * Outside the menu's 16px corners shows the page under it, which the two
 * frames have in different places; the radius is asserted below.
 */
const CORNER_MASKS = [0, 240].flatMap((left) =>
  [0, 231].map((top) => ({ left, top, width: 17, height: 17 })),
)

test('404 overlays its mockup', async ({ page, browser }) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto(PATH)
  await expectToOverlayMockup({
    page,
    browser,
    label: 'notfound-default',
    mockup: { name: 'NotFound', state: { open: false } },
    masks: [HEADER_MASK, await readPortraitMask(page)],
  })
})

// On a large screen the 404 grows and stands in the frame's middle (block 9).
test('404 on a large screen overlays NotFoundGrande', async ({
  page,
  browser,
}) => {
  await page.setViewportSize(LARGE_VIEWPORT)
  await page.goto(PATH)
  await expectToOverlayMockup({
    page,
    browser,
    label: 'notfound-grande',
    mockup: { name: 'NotFoundGrande', state: { open: false } },
    masks: [await readHeaderMask(page), await readPortraitMask(page)],
  })
})

test('404 with the language menu open overlays its mockup', async ({
  page,
  browser,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto(PATH)
  await page.getByRole('banner').getByRole('button', { name: /IT/ }).click()
  await expect(page.getByRole('menuitemradio').first()).toBeVisible()
  await page.mouse.move(0, 899)
  await waitForEntrances(page)
  // What the corner masks hide, and what lies outside the compared box.
  await expect(page.getByRole('dialog')).toHaveCSS('border-radius', '16px')
  await expect(page.getByRole('dialog')).toHaveCSS(
    'box-shadow',
    /rgba\(0, 0, 0, 0\.12\) 0px 12px 32px/,
  )
  // Where the menu opens follows the shared header's buttons, on a fraction
  // of a pixel that depends on the platform's text widths, and glyphs are
  // drawn there. Move the button the menu hangs from until the menu's own
  // layout sits on whole pixels.
  const fraction = await page
    .getByRole('dialog')
    .evaluate((menu) => menu.getBoundingClientRect().left % 1)
  await page
    .getByRole('banner')
    .getByRole('button', { name: /IT/ })
    .evaluate((button, shift) => {
      button.style.marginInlineEnd = `${String(shift)}px`
    }, fraction)
  await expect
    .poll(() =>
      page
        .getByRole('dialog')
        .evaluate((menu) => menu.getBoundingClientRect().left % 1),
    )
    .toBe(0)
  await expectToOverlayMockup({
    page,
    browser,
    label: 'notfound-menu-open',
    mockup: {
      name: 'NotFound',
      state: { open: true },
      // The live menu is a popover, painted in a layer of its own, where
      // Linux smooths text in grey; in the page it would use coloured
      // sub-pixels. Give the drawn menu a layer too.
      prepare: async (mockup) => {
        await mockup.getByRole('menu').evaluate((menu) => {
          menu.style.willChange = 'transform'
        })
      },
    },
    // The menu is compared, the page under it by the closed state.
    part: {
      live: page.getByRole('dialog'),
      mockup: (mockup) => mockup.getByRole('menu'),
    },
    masks: CORNER_MASKS,
  })
})

const TYPE = [
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'color',
  'background-color',
  'border-radius',
]

/** Each mockup's `.piece`, and ours in the same order. */
const PIECE = [
  'background-color',
  'border-radius',
  'border-top-width',
  'width',
  'height',
  'animation-name',
  'animation-duration',
  'animation-delay',
  'animation-iteration-count',
  'animation-timing-function',
  'transition-duration',
  'transition-timing-function',
]

const pieces = (page: Page) =>
  page
    .getByRole('main')
    .locator('[aria-hidden="true"]:not([data-ritratto]) > *')

test('404 computes the mockup’s type, fills, motion and entrances', async ({
  page,
  context,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto(PATH)
  const mockup = await context.newPage()
  await mockup.setViewportSize(VIEWPORT)
  await openMockupFrame(mockup, 'NotFound', 0, { state: { open: false } })
  // The frame is opened still; its motion is what is read here.
  await unfreezeMockup(mockup)
  const main = page.getByRole('main')
  for (const [name, toElement] of [
    ['eyebrow', (frame: Locator) => frame.getByText('Errore 404')],
    ['title', (frame: Locator) => frame.getByRole('heading', { level: 1 })],
    ['body', (frame: Locator) => frame.getByText(/^Il blocco/)],
  ] as const) {
    expect(await readStyles(toElement(main), TYPE), name).toEqual(
      await readStyles(toElement(mockup.locator('body')), TYPE),
    )
  }
  for (const name of ['Torna alla home', 'Vai ai lavori']) {
    const live = main.getByRole('link', { name })
    const drawn = mockup.getByRole('link', { name })
    for (const property of ['background-color', 'border-radius', 'height']) {
      expect(await readStyles(live, [property]), name).toEqual(
        await readStyles(drawn, [property]),
      )
    }
  }
  const drawnPieces = mockup.locator('.piece')
  await expect(drawnPieces).toHaveCount(4)
  await expect(pieces(page)).toHaveCount(4)
  for (let index = 0; index < 4; index++) {
    expect(
      await readStyles(pieces(page).nth(index), PIECE),
      `piece ${String(index)}`,
    ).toEqual(await readStyles(drawnPieces.nth(index), PIECE))
  }
  // The mockup tilts with `transform`, we with `rotate`: same tilts, in
  // order (the pixel diff above places them).
  const tilts = await Promise.all(
    [0, 1, 2, 3].map((index) =>
      readStyles(pieces(page).nth(index), ['rotate']),
    ),
  )
  expect(tilts.map((tilt) => tilt.rotate)).toEqual([
    '-18deg',
    '12deg',
    '-8deg',
    '4deg',
  ])
  // Entrances: the text rises in three steps, as the mockup's `.hero-rise`.
  const rising = (frame: Locator) => [
    frame.getByText('Errore 404'),
    frame.getByRole('heading', { level: 1 }),
    frame.getByText(/^Il blocco/),
  ]
  const toEntrance = (element: Locator) =>
    readStyles(element, [
      'animation-delay',
      'animation-duration',
      'animation-timing-function',
    ])
  // The mockup rises each line's own box, or the box around it.
  const drawnEntrances = await Promise.all(
    ['.hero-rise:not(.d1):not(.d2)', '.hero-rise.d1', '.hero-rise.d2'].map(
      (selector) => toEntrance(mockup.locator(selector).first()),
    ),
  )
  expect(await Promise.all(rising(main).map(toEntrance))).toEqual(
    drawnEntrances,
  )
})

test('404 pieces settle and lift under the pointer, and links are focusable', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto(PATH)
  const piece = pieces(page).nth(1)
  await piece.hover({ force: true })
  // The mockup's hover: no tilt, 12px up.
  await expect(piece).toHaveCSS('rotate', '0deg')
  await expect(piece).toHaveCSS('translate', /-12px|0px -/)
  const home = page
    .getByRole('main')
    .getByRole('link', { name: 'Torna alla home' })
  await home.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(home).toBeFocused()
  await expect(home).not.toHaveCSS('outline-style', 'none')
})

test('404 keeps still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(PATH)
  await expect(pieces(page).first()).toHaveCSS('animation-name', 'none')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS(
    'animation-name',
    'none',
  )
})

for (const viewport of [VIEWPORT, { width: 1280, height: 720 }]) {
  test(`404 has no overlaps at ${String(viewport.width)}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto(PATH)
    await waitForEntrances(page)
    const main = page.getByRole('main')
    await expectNoOverlap(page, [
      page.getByRole('banner'),
      main.getByRole('heading', { level: 1 }),
      main.getByText(/^Il blocco/),
      main.getByRole('link', { name: 'Torna alla home' }),
      // The board tucks the second piece under the header; the third stands
      // clear of everything.
      pieces(page).nth(2),
    ])
  })
}

// The mockup draws no narrow layout: below `lg` the pieces follow the text.
test('404 stacks in one column under 1024px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(PATH)
  await waitForEntrances(page)
  await expectNoOverlap(page, [
    page.getByRole('main').getByRole('heading', { level: 1 }),
    page.getByRole('main').getByRole('link', { name: 'Torna alla home' }),
    pieces(page).nth(1),
  ])
})

test('404 says the mockup’s words in the four languages', async ({
  page,
  context,
}) => {
  const mockup = await context.newPage()
  for (const lang of ['it', 'en', 'fr', 'de'] as const) {
    await openMockupFrame(mockup, 'NotFound', 0, {
      state: { open: false, lang },
    })
    await page.goto(lang === 'it' ? PATH : `/${lang}${PATH}`)
    // One allowed difference: the mockup writes "Errore 404" in every
    // language; the site translates it (PLAN: four locales).
    const drawn = await mockup
      .locator('h1')
      .locator('..')
      .locator('> *')
      .allInnerTexts()
    const live = await page
      .getByRole('heading', { level: 1 })
      .locator('..')
      .locator('> *')
      .allInnerTexts()
    const words = (texts: string[]) => texts.join(' ').split(/\s+/)
    const eyebrows = { it: 'Errore', en: 'Error', fr: 'Erreur', de: 'Fehler' }
    expect(words(live), lang).toEqual([
      eyebrows[lang],
      ...words(drawn).slice(1),
    ])
  }
})
