import { readFileSync } from 'node:fs'

import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

import { test } from './cms-test'
import {
  BOARD_APPEARANCE_DRAFT,
  expectSheetScreenToOverlay,
  expectSliders,
  readDrawnSliders,
  readLiveSliders,
  stubSiteBoard,
  toSliderMasks,
  toSliderShare,
  writeRowMarkFont,
  writeSliderShares,
  writeTouchFields,
} from './sito-boards'
import { waitForStillness } from './stillness.fixture'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'

/** Tema e tipografia against the Tema and TemaScala boards. */

const SEEDED_TITLES = [
  ['Madisoft', 'surface'],
  ['SDK e-receipts', 'blue'],
  ['Expo Mutual TLS', 'accent'],
  ['Ordini da QR', 'orange'],
  ['LECO', 'yellow'],
  ['Parseur', 'teal'],
  ['Wortschatz', 'purple'],
  ['Bussola', 'gray'],
  ['Comanda', 'surface'],
] as const
const PROJECTS = SEEDED_TITLES.map(([title, colorToken], index) => ({
  key: `progetto-${String(index)}`,
  title,
  colorToken,
  year: 2026,
}))

const DRAFT = {
  ...BOARD_APPEARANCE_DRAFT,
  fields: {
    ...BOARD_APPEARANCE_DRAFT.fields,
    theme: {
      ...BOARD_APPEARANCE_DRAFT.fields.theme,
      fonts: { body: 'Figtree', heading: 'Figtree', code: 'SF Mono' },
    },
  },
}

/** The sliders' places between the boards' own ends. */
const SHARES: Partial<Record<string, number[]>> = {
  Scala: [
    toSliderShare(16, { min: 12, max: 20 }),
    toSliderShare(1.25, { min: 1.1, max: 1.5 }),
  ],
  Forma: [toSliderShare(1, { min: 0.5, max: 2 })],
}

/** The radii the site's theme gives at 1×: the boards' third one is an example. */
const writeRadii = (mockup: Page) =>
  mockup
    .locator('aside.dr .db > div[style*="gap:10px"] > span')
    .evaluateAll((corners: HTMLElement[]) => {
      for (const [index, radius] of ['8px', '12px', '16px'].entries()) {
        corners[index]?.style.setProperty('border-radius', radius)
      }
    })

const STICKY_PANEL_CSS = `
  aside.dr { position: sticky; top: 0; height: 100vh; align-self: flex-start }`

async function openBoard(page: Page, board: string) {
  await stubSiteBoard(
    page,
    { 'projects:listChoices': PROJECTS },
    { appearance: DRAFT },
  )
  await openForBoard(page, board, '/cms/tema')
  await expect(page.getByText('Salvato · 14:32')).toBeVisible()
  await expect(page.getByText('4 modifiche in bozza.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Comanda/ })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

async function openRow(page: Page, name: string) {
  await page.getByRole('button', { name: new RegExp(`^.{0,3}${name}`) }).click()
  // The boards draw no row under the pointer.
  await page.mouse.move(0, 0)
}

const toSample = (page: Page, role: string) =>
  page.getByRole('main').getByText(role, { exact: true }).last()

/**
 * The true values the boards' example ones give way to. Sizes: the stored 16px
 * times 1.25 to the step. The three display titles: the site's theme.
 */
const SIZES = [61, 49, 39, 25, 20, 16, 13]
const EXACT_SIZES = [61.04, 48.832, 39.056, 25.008, 20, 16, 12.8]
/** A token of the site's theme, read from the CSS it ships. */
function readSiteTheme(pattern: RegExp): string {
  const css = readFileSync('src/themes/portfolio/portfolio.css', 'utf8')
  const value = pattern.exec(css)?.[1]
  if (value === undefined) {
    throw new Error(`The site's theme has no ${String(pattern)}`)
  }
  return value
}

const DISPLAY_STYLES = [1, 2, 3].map((level) => ({
  fontWeight: readSiteTheme(
    new RegExp(`--text-display-${String(level)}-weight: ([\\d.]+);`),
  ),
  lineHeight: readSiteTheme(
    new RegExp(`--text-display-${String(level)}-leading: ([\\d.]+);`),
  ),
  letterSpacing: readSiteTheme(
    new RegExp(
      `\\.astryx-heading\\[data-type="display-${String(level)}"\\] \\{[^}]*letter-spacing: ([^;]+);`,
    ),
  ),
}))

/** The true sizes, as numbers and as the sample each is drawn in. */
async function writeScale(mockup: Page) {
  await mockup.evaluate(
    ({ sizes, exact, display }) => {
      const lines = document.querySelectorAll<HTMLElement>(
        '.grey .spl > span:first-child',
      )
      for (const [index, line] of lines.entries()) {
        Object.assign(line.style, {
          fontSize: `${String(exact[index])}px`,
          ...display[index],
        })
        const size = line.nextElementSibling
        if (size) {
          size.textContent = String(sizes[index])
        }
      }
      const listed = document.querySelectorAll('aside.dr .list .row .mono')
      for (const [index, size] of listed.entries()) {
        size.textContent = `${String(sizes[index])} px`
      }
    },
    { sizes: SIZES, exact: EXACT_SIZES, display: DISPLAY_STYLES },
  )
}

/**
 * The boards are compared with their own face, not a fallback: the weights the
 * true values ask for are loaded before the picture.
 */
async function expectFigtree(mockup: Page) {
  const loaded = await mockup.evaluate(async () => {
    const fonts = [600, 800].map((weight) => `${String(weight)} 16px Figtree`)
    const faces = await Promise.all(
      fonts.map((font) => document.fonts.load(font)),
    )
    return fonts.every(
      (font, index) =>
        document.fonts.check(font) && (faces[index]?.length ?? 0) > 0,
    )
  })
  expect(loaded).toBe(true)
}

test('the three display titles follow the site’s theme', async ({
  ownerPage,
}) => {
  await openBoard(ownerPage, 'Tema')

  for (const [index, role] of [
    'Titoli dei capitoli',
    'Titoli di sezione',
    'Titoli in pagina',
  ].entries()) {
    const size = EXACT_SIZES[index] ?? 0
    const { fontWeight, lineHeight, letterSpacing } =
      DISPLAY_STYLES[index] ?? {}
    const sample = toSample(ownerPage, role)
    await expect(sample).toHaveCSS('font-weight', fontWeight ?? '')
    const drawn = await sample.evaluate((element) => {
      const style = getComputedStyle(element)
      return [style.lineHeight, style.letterSpacing].map(Number.parseFloat)
    })
    expect(drawn[0]).toBeCloseTo(size * Number(lineHeight), 1)
    expect(drawn[1]).toBeCloseTo(
      size * Number.parseFloat(letterSpacing ?? ''),
      1,
    )
  }
})

for (const [board, label, state, row] of [
  ['Tema', 'Tema', 3, 'Ordini da QR'],
  ['Tema', 'Tema-chiuso', -1, undefined],
  ['Tema', 'Tema-font', 10, 'Font Figtree'],
  ['Tema', 'Tema-forma', 11, 'Forma e modalità'],
  ['TemaScala', 'TemaScala', 9, 'Scala del testo'],
  ['TTema', 'TTema', -1, undefined],
  ['TTemaD', 'TTemaD', 3, 'Ordini da QR'],
  ['TTemaScala', 'TTemaScala', 9, 'Scala del testo'],
] as const) {
  test(label, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, board)
    if (row !== undefined) {
      await openRow(ownerPage, row)
    }
    await waitForStillness(ownerPage)
    const isSheet = board.startsWith('TTema') && row !== undefined
    const shares = SHARES[row?.split(' ')[0] ?? ''] ?? []
    const live = await readLiveSliders(ownerPage)
    let drawn: Awaited<ReturnType<typeof readDrawnSliders>> = []

    const prepare = async (mockup: Page) => {
      await writeRowMarkFont(mockup)
      // As the boards' menu (`STICKY_MENU_CSS`): the panel stays in the
      // window, while the true sizes make the page taller than it.
      if (!board.startsWith('TTema')) {
        await mockup.addStyleTag({ content: STICKY_PANEL_CSS })
      }
      await writeScale(mockup)
      await expectFigtree(mockup)
      await writeRadii(mockup)
      const ranges = 'aside input[type=range]'
      await writeSliderShares(mockup, shares, ranges)
      if (isSheet) {
        await writeTouchFields(mockup)
      }
      drawn = await readDrawnSliders(mockup, ranges)
      // Lay the native radios out again, so they are painted where they end up.
      await mockup
        .locator('input[type=radio]')
        .evaluateAll((radios: HTMLInputElement[]) => {
          for (const radio of radios) {
            radio.style.display = 'none'
            radio.getBoundingClientRect()
            radio.style.display = ''
          }
        })
    }
    const masks = toSliderMasks(live.boxes)
    if (isSheet) {
      await expectSheetScreenToOverlay(
        { page: ownerPage, browser },
        board,
        prepare,
        masks,
      )
    } else {
      await expectToOverlayCmsBoard({
        page: ownerPage,
        browser,
        board,
        label,
        ...(label !== 'TTema' && { state: { ['i']: state } }),
        prepare,
        masks,
      })
    }
    expectSliders(live, drawn, shares)
  })
}

test('under a finger the preview keeps the computed sizes', async ({
  ownerPage,
}) => {
  const session = await ownerPage.context().newCDPSession(ownerPage)
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await ownerPage.setViewportSize({ width: 390, height: 844 })
  await ownerPage.goto('/cms/tema')

  await expect(toSample(ownerPage, 'Titoli di sezione')).toHaveCSS(
    'font-size',
    '48.832px',
  )
})

test('the preview is drawn at the computed sizes', async ({ ownerPage }) => {
  await openBoard(ownerPage, 'Tema')

  // The largest step at the stored 16px and 1.25: 16 × 1.25⁶, rounded as the token is.
  const largest = toSample(ownerPage, 'Titoli dei capitoli')
  await expect(largest).toHaveCSS('font-size', '61.04px')
  await expect(largest).toHaveCSS('font-weight', '800')
  await openRow(ownerPage, 'Scala del testo')
  await ownerPage.getByRole('slider', { name: 'Base' }).press('ArrowRight')
  await expect(largest).toHaveCSS('font-size', '64.848px')
})

/** WCAG contrast of an element's text on the ground under it. */
const readContrast = (element: Locator) =>
  element.evaluate((node) => {
    const context = document.createElement('canvas').getContext('2d')
    const toLuminance = (color: string) => {
      if (!context) {
        return 0
      }
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [red = 0, green = 0, blue = 0] = [
        ...context.getImageData(0, 0, 1, 1).data,
      ]
        .map((channel) => channel / 255)
        .map((value) =>
          value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
        )
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }
    let ground: Element | null = node
    while (
      ground &&
      getComputedStyle(ground).backgroundColor === 'rgba(0, 0, 0, 0)'
    ) {
      ground = ground.parentElement
    }
    const ink = toLuminance(getComputedStyle(node).color)
    const fill = toLuminance(
      ground ? getComputedStyle(ground).backgroundColor : '#fff',
    )
    return (Math.max(ink, fill) + 0.05) / (Math.min(ink, fill) + 0.05)
  })

test('every colour reads on its swatch, and the panel says so', async ({
  ownerPage,
}) => {
  await openBoard(ownerPage, 'Tema')
  await expect(ownerPage.getByText('contrasto basso')).toHaveCount(0)
  for (const [title] of SEEDED_TITLES) {
    const mark = ownerPage
      .getByRole('button', { name: new RegExp(`^.{0,3}${title}`) })
      .locator('xpath=ancestor::li')
      .locator('[aria-hidden="true"] span')
      .first()
    expect(await readContrast(mark), title).toBeGreaterThanOrEqual(4.5)
  }

  await openRow(ownerPage, 'Ordini da QR')
  const notice = ownerPage.getByText('Contrasto ok.')
  await expect(notice).toBeInViewport({ ratio: 1 })
  expect(await readContrast(notice)).toBeGreaterThanOrEqual(4.5)
})

test('the keyboard opens a row, steps a slider and comes back', async ({
  ownerPage,
}) => {
  await openBoard(ownerPage, 'Tema')
  const row = ownerPage.getByRole('button', { name: /Scala del testo/ })
  await row.focus()
  await ownerPage.keyboard.press('Enter')
  const base = ownerPage.getByRole('slider', { name: 'Base' })
  await base.focus()
  await ownerPage.keyboard.press('Shift+Tab')
  await ownerPage.keyboard.press('Tab')
  await expect(base).toBeFocused()
  await expect(base).not.toHaveCSS('outline-style', 'none')
  await ownerPage.keyboard.press('Escape')
  await expect(row).toBeFocused()

  await openRow(ownerPage, 'Font Figtree')
  await ownerPage.getByRole('combobox', { name: 'Codice' }).click()
  const menu = ownerPage.getByRole('listbox')
  await expect(menu).toBeInViewport({ ratio: 1 })
})

const PANELS = ['Scala del testo', 'Font', 'Forma e modalità', 'Ordini da QR']

/** What scrolls sideways, is cut, or is broken inside a word. */
function findCut(page: Page) {
  return page.evaluate(() => {
    const found: string[] = []
    for (const box of document.querySelectorAll<HTMLElement>(
      'main, dialog, dialog div, aside',
    )) {
      const { overflowX } = getComputedStyle(box)
      if (overflowX !== 'visible' && box.scrollWidth > box.clientWidth + 1) {
        found.push(`scrolls sideways: ${box.textContent.slice(0, 40)}`)
      }
    }
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    )
    const range = document.createRange()
    while (walker.nextNode()) {
      const node = walker.currentNode
      for (const word of (node.textContent ?? '').matchAll(/\p{L}{2,}/gu)) {
        range.setStart(node, word.index)
        range.setEnd(node, word.index + word[0].length)
        if (range.getClientRects().length > 1) {
          found.push(`broken: ${word[0]}`)
        }
      }
    }
    return found
  })
}

for (const width of [320, 390, 768, 1024, 1180]) {
  test(`no name is cut or broken at ${String(width)}px`, async ({
    ownerPage,
  }) => {
    await openBoard(ownerPage, 'Tema')
    await ownerPage.setViewportSize({ width, height: 900 })
    for (const name of PANELS) {
      await openRow(ownerPage, name)
      await expect(
        ownerPage.getByRole('button', { name: 'Chiudi' }),
      ).toBeVisible()
      expect(await findCut(ownerPage), name).toEqual([])
      await ownerPage.keyboard.press('Escape')
    }
    expect(
      await ownerPage.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBeLessThanOrEqual(0)
  })
}

test('no axe violations with each panel open', async ({ ownerPage }) => {
  await openBoard(ownerPage, 'Tema')
  for (const name of PANELS) {
    await openRow(ownerPage, name)
    await waitForStillness(ownerPage)
    const { violations } = await new AxeBuilder({ page: ownerPage }).analyze()
    expect(
      violations.map(({ id }) => id),
      name,
    ).toEqual([])
    await ownerPage.keyboard.press('Escape')
  }
})
