import { readFileSync } from 'node:fs'

import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

import { test } from './cms-test'
import {
  BOARD_APPEARANCE_DRAFT,
  expectSheetScreenToOverlay,
  expectSliders,
  keepDraft,
  readDrawnSliders,
  readLiveSliders,
  stubSiteBoard,
  toSliderMasks,
  toSliderShare,
  writeSliderShares,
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

/** A board's text scale: the base and the ratio it is drawn at. */
interface Scale {
  basePx: number
  ratio: number
}
const SCALE: Scale = { basePx: 16, ratio: 1.25 }
/** TemaScalaLimite: the largest base, at the ratio where «Engineer.» still fits. */
const LIMIT_SCALE: Scale = { basePx: 20, ratio: 1.27 }

const toDraft = ({ basePx, ratio }: Scale) => ({
  ...BOARD_APPEARANCE_DRAFT,
  fields: {
    ...BOARD_APPEARANCE_DRAFT.fields,
    theme: {
      ...BOARD_APPEARANCE_DRAFT.fields.theme,
      basePx,
      ratio,
      fonts: { body: 'Figtree', heading: 'Figtree', code: 'SF Mono' },
    },
  },
})

/**
 * The sliders' places between the ends the screen gives them: the ratio's
 * right end is where the phone's widest 5xl word stops it (1.32 at base 16).
 */
const SHARES: Partial<Record<string, number[]>> = {
  Scala: [
    toSliderShare(16, { min: 12, max: 20 }),
    toSliderShare(1.25, { min: 1.1, max: 1.32 }),
  ],
  ScalaLimite: [
    toSliderShare(20, { min: 12, max: 20 }),
    toSliderShare(1.27, { min: 1.1, max: 1.27 }),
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

async function openBoard(page: Page, board: string, scale = SCALE) {
  await stubSiteBoard(
    page,
    { 'projects:listChoices': PROJECTS },
    { appearance: toDraft(scale) },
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

/** The steps listed, from 5xl to sm, as powers of the ratio. */
const STEPS = [6, 5, 4, 2, 1, 0, -1]
/**
 * The sizes a scale gives, as the site's tokens round them (a thousandth of
 * a rem): the samples are drawn at these, the list says them in whole px.
 */
const toExactSizes = ({ basePx, ratio }: Scale) =>
  STEPS.map(
    (step) => (Math.round((basePx * ratio ** step * 1000) / 16) / 1000) * 16,
  )
const EXACT_SIZES = toExactSizes(SCALE)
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

/**
 * The true sizes, as numbers and as the sample each is drawn in. Returns the
 * numbers the board said otherwise: the Scala boards say the true ones.
 */
async function writeScale(mockup: Page, scale: Scale) {
  const exact = toExactSizes(scale)
  return mockup.evaluate(
    ({ sizes, exact, display }) => {
      const rewritten: string[] = []
      const write = (element: Element | null, text: string) => {
        if (element && element.textContent !== text) {
          rewritten.push(`${element.textContent} → ${text}`)
          element.textContent = text
        }
      }
      const lines = document.querySelectorAll<HTMLElement>(
        '.grey .spl > span:first-child',
      )
      // The screen never draws 5xl past a quarter of the card (`25cqw`), so a
      // long word stays whole: the first sample keeps to the same rule.
      lines[0]?.parentElement?.parentElement?.style.setProperty(
        'container-type',
        'inline-size',
      )
      for (const [index, line] of lines.entries()) {
        const size = `${String(exact[index])}px`
        Object.assign(line.style, {
          fontSize: index === 0 ? `min(${size}, 25cqw)` : size,
          ...display[index],
        })
        write(line.nextElementSibling, String(sizes[index]))
      }
      const listed = document.querySelectorAll('aside.dr .list .row .mono')
      for (const [index, size] of listed.entries()) {
        write(size, `${String(sizes[index])} px`)
      }
      return rewritten
    },
    { sizes: exact.map(Math.round), exact, display: DISPLAY_STYLES },
  )
}

/**
 * The Scala row's mark says the base. TemaScalaLimite and TTemaScalaLimite
 * draw it at 20 in the row's words but left its mark at 16.
 */
const writeScaleMark = (mockup: Page, { basePx }: Scale) =>
  mockup
    .locator('button', { hasText: 'Scala del testo' })
    .locator('.th')
    .evaluateAll((marks, base) => {
      for (const mark of marks) {
        mark.textContent = base
      }
    }, String(basePx))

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

test('a window narrowed for a moment leaves the page where it was', async ({
  ownerPage,
}) => {
  await openBoard(ownerPage, 'Tema')
  await openRow(ownerPage, 'Font Figtree')
  await waitForStillness(ownerPage)
  const readScroll = () => ownerPage.evaluate(() => window.scrollY)
  expect(await readScroll()).toBe(0)

  // What a full-page picture does: the panel goes to the phone sheet and back.
  await ownerPage.setViewportSize({ width: 1, height: 900 })
  await expect(ownerPage.getByRole('dialog')).toBeVisible()
  await ownerPage.setViewportSize({ width: 1440, height: 900 })
  await expect(
    ownerPage.getByRole('complementary', { name: 'Font' }),
  ).toBeVisible()

  expect(await readScroll()).toBe(0)
})

for (const [board, label, state, row] of [
  ['Tema', 'Tema', 3, 'Ordini da QR'],
  ['Tema', 'Tema-chiuso', -1, undefined],
  ['Tema', 'Tema-font', 10, 'Font Figtree'],
  ['Tema', 'Tema-forma', 11, 'Forma e modalità'],
  ['TemaScala', 'TemaScala', 9, 'Scala del testo'],
  ['TemaScalaLimite', 'TemaScalaLimite', 9, 'Scala del testo'],
  ['TTema', 'TTema', -1, undefined],
  ['TTemaD', 'TTemaD', 3, 'Ordini da QR'],
  ['TTemaScala', 'TTemaScala', 9, 'Scala del testo'],
  ['TTemaScalaLimite', 'TTemaScalaLimite', 9, 'Scala del testo'],
] as const) {
  test(label, async ({ ownerPage, browser }) => {
    const isLimit = board.endsWith('Limite')
    const scale = isLimit ? LIMIT_SCALE : SCALE
    await openBoard(ownerPage, board, scale)
    if (row !== undefined) {
      await openRow(ownerPage, row)
    }
    if (board.includes('Scala')) {
      // The ratio's end waits for the phone titles to be measured.
      await expect(
        ownerPage.getByText(isLimit ? /non sta nel telefono/ : 'Da 1,1 a 1,32'),
      ).toBeVisible()
    }
    await waitForStillness(ownerPage)
    const isSheet = board.startsWith('TTema') && row !== undefined
    const panel = `${row?.split(' ')[0] ?? ''}${isLimit ? 'Limite' : ''}`
    const shares = SHARES[panel] ?? []
    const live = await readLiveSliders(ownerPage)
    let drawn: Awaited<ReturnType<typeof readDrawnSliders>> = []

    const prepare = async (mockup: Page) => {
      // As the boards' menu (`STICKY_MENU_CSS`): the panel stays in the
      // window, while the true sizes make the page taller than it.
      if (!board.startsWith('TTema')) {
        await mockup.addStyleTag({ content: STICKY_PANEL_CSS })
      }
      const rewritten = await writeScale(mockup, scale)
      if (board.includes('Scala')) {
        expect(rewritten, 'sizes the Scala board says otherwise').toEqual([])
      }
      if (isLimit) {
        await writeScaleMark(mockup, scale)
      }
      await expectFigtree(mockup)
      await writeRadii(mockup)
      const ranges = 'aside input[type=range]'
      await writeSliderShares(mockup, shares, ranges)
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
  await keepDraft(ownerPage)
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
