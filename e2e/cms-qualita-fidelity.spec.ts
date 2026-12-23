import type { Browser, Locator, Page } from '@playwright/test'
import { expect } from '@playwright/test'

import {
  DOCUMENT,
  GLOSSARY,
  GLOSSARY_FORM,
  openScreen,
  OVERVIEW,
  RULES,
  SHELL_DATA,
  SOURCES,
  SUGGESTION,
  TODAY,
  toRule,
} from './cms-qualita-data'
import { test } from './cms-test'
import { waitForEntrances } from './stillness.fixture'
import {
  expectPartToOverlay,
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'
import { stubConvexQueries } from './visual/convex-stub'
import { openMockupFrame } from './visual/mockup-page'

/**
 * Fonti, Regole and Traduzioni against their boards. The data is the boards',
 * answered on the wire. What differs on purpose is written into the board, or
 * taken off the screen before the shot:
 * - a source has one label and its origin, the board two lines of names;
 * - the manual panel keeps the text code, and the AI box of the rules keeps
 *   its fifth item: both are on screen today and on no board;
 * - the assistant of a translated field also says what every assistant does:
 *   the proposal's state and cost, the request's button, the line about what
 *   the model is sent and the month's spend. The boards' box stops at the
 *   decision.
 * Regole is drawn with the board's kinds and order; the real catalog has other
 * always-on checks, and the screen shows whatever it is given.
 */

/*
 * The same screen has to give the same picture at every run. No partial raster
 * and no GPU compositing: a moved panel or sheet keeps some lines of text a
 * pixel off.
 */
test.use({
  launchOptions: {
    args: ['--disable-partial-raster', '--disable-gpu-compositing'],
  },
})

/** Hidden from the screen's picture only; the board draws no icon. */
const DATE_ICON_CSS = '.astryx-date-input button { display: none }'

/** The second line of each row: the board's measure, then where it is read. */
const SOURCE_ORIGINS = [
  ['Download nell’ultimo anno', '@a-cube-io/ereceipts-js-sdk'],
  ['Download nell’ultimo anno', 'example/expo-mtls'],
  ['Commit miei', 'example/sdk'],
  ['Commit miei', 'example/expo'],
  ['Commit miei', 'example/leco'],
  ['Commit con Claude', 'example/orders'],
  ['Commit', 'example/bussola'],
  ['Commit', 'example/comanda'],
  ['Commit', 'example/parseur'],
  ['PR mergiati', 'Ricerca del 23 nov 2026'],
  ['File di test', 'Conteggio del 1 set 2026'],
] as const

const writeFontiTexts = (mockup: Page) =>
  writeBoardTexts(mockup, [
    ...SOURCE_ORIGINS,
    [
      'Come si scrivono i numeri grandi sul sito',
      'Come si scrivono i numeri grandi sul sito. Il separatore segue la lingua della pagina.',
    ],
  ])

/** `Traduzioni*` starts with a T too. */
const isPhone = (board: string) => /^T(?!raduzioni)/.test(board)

/** Phone: the sheet; computer: the column beside the screen. */
const toPanel = (page: Page, board: string, name: string) =>
  page.getByRole(isPhone(board) ? 'dialog' : 'complementary', { name })

/**
 * The pointer and the focus ring would light a button, and typing scrolls:
 * the window by a different amount each run (the sticky menu and panel move
 * with it), a sheet's body too.
 */
async function settle(page: Page) {
  await page.mouse.move(0, 0)
  await waitForEntrances(page)
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    for (const element of document.querySelectorAll('*')) {
      element.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    // Taking a whole page, Chromium now and then resizes the window to 1x1:
    // the panel turns into the phone sheet and back, and the page scrolls.
    window.addEventListener('scroll', () => {
      if (window.scrollY !== 0) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      }
    })
  })
}

const STICKY_PANEL_CSS =
  'aside.dr { position: sticky; top: 0; align-self: flex-start; height: 100vh }'

/** A phone's controls are 44px to the touch here; its boards draw 40. */
const PHONE_TARGETS_CSS = 'select.in, input.in { min-height: 44px }'
/**
 * With those, the new source's five controls take its sheet to the cap, 56px
 * of window left: the body shrinks and scrolls, as ours does. `!important`
 * beats the height the harness fixes before the controls grow.
 */
const PHONE_CAPPED_SHEET_CSS = `${PHONE_TARGETS_CSS}
  aside.dr { height: calc(100vh - 56px) !important }
  aside.dr .db { min-height: 0 }
  aside.dr .df { position: static }`

/** Where something sits in `root`, what it says and in what type. */
async function readDrawn(piece: Locator, root: Locator) {
  const from = await root.elementHandle()
  return piece.evaluate((element, base) => {
    const own = element.getBoundingClientRect()
    const origin = (base as Element).getBoundingClientRect()
    const text =
      element instanceof HTMLSelectElement
        ? (element.selectedOptions[0]?.text ?? '')
        : element.textContent.trim()
    const worded = element.querySelector('[role="combobox"] span') ?? element
    const { fontSize, fontWeight, color } = getComputedStyle(worded)
    return {
      box: [
        own.left - origin.left,
        own.top - origin.top,
        own.width,
        own.height,
      ].map(Math.round),
      text,
      type: text === '' ? [] : [fontSize, fontWeight, color],
    }
  }, from)
}

async function readAll(pieces: Locator, root: Locator) {
  const all = await pieces.all()
  expect(all.length).toBeGreaterThan(0)
  return Promise.all(all.map((piece) => readDrawn(piece, root)))
}

/**
 * The rounded corners of a list, which `overflow: hidden` antialiases a shade
 * differently at the same place: squared on both, after its box, radius and
 * border are checked to be the same.
 */
async function readFrame(list: Locator, root: Locator) {
  const { box } = await readDrawn(list, root)
  const frame = await list.evaluate((element) => {
    const { borderRadius, borderTopWidth, borderTopColor } =
      getComputedStyle(element)
    return [borderRadius, borderTopWidth, borderTopColor]
  })
  return { box, frame }
}

const squareCorners = (list: Locator) =>
  list.evaluate((element: HTMLElement) => {
    element.style.setProperty('border-radius', '0', 'important')
  })

/**
 * A native select first laid out before Figtree arrives is painted 1px high:
 * laid out again, it paints as the screen's. As in `relayoutSelects` of ticket
 * 34.
 */
const relayoutSelects = (mockup: Page) =>
  mockup.evaluate(() => {
    for (const select of document.querySelectorAll('select')) {
      select.style.display = 'none'
      select.getBoundingClientRect()
      select.style.display = ''
    }
  })

/**
 * Selects as wide as their words. Chromium on Linux sizes the board's native
 * one a pixel off the Selector: within that pixel it takes the screen's width.
 */
interface Widths {
  live: Locator
  drawn: (mockup: Page) => Locator
}

const readWidths = (selects: Locator) =>
  selects.evaluateAll((elements) =>
    elements.map((element) =>
      Math.round(element.getBoundingClientRect().width),
    ),
  )

async function fitWidths(selects: Locator, widths: number[]) {
  const drawn = await readWidths(selects)
  expect(drawn).toHaveLength(widths.length)
  for (const [index, width] of widths.entries()) {
    expect(Math.abs((drawn[index] ?? 0) - width)).toBeLessThan(1.5)
    if (process.platform === 'linux') {
      await selects.nth(index).evaluate((select: HTMLElement, px) => {
        select.style.width = `${String(px)}px`
      }, width)
    }
  }
}

/** A board compared whole, with its controls at the height of ours. */
async function expectBoard({
  prepare,
  widths,
  ...options
}: Parameters<typeof expectToOverlayCmsBoard>[0] & { widths?: Widths }) {
  await waitForEntrances(options.page)
  const shown = widths && (await readWidths(widths.live))
  await expectToOverlayCmsBoard({
    ...options,
    prepare: async (mockup) => {
      if (isPhone(options.board)) {
        await mockup.addStyleTag({ content: PHONE_TARGETS_CSS })
      }
      await prepare?.(mockup)
      await relayoutSelects(mockup)
      if (widths && shown) {
        await fitWidths(widths.drawn(mockup), shown)
      }
    },
  })
}

/** Under the Fonti's list, and behind their panels. */
const toSeparatorWidths = (page: Page): Widths => ({
  live: page
    .locator('main .astryx-selector')
    .filter({ hasText: 'Mostra il numero esatto' }),
  drawn: (mockup) =>
    mockup.locator('select').filter({ hasText: 'Mostra il numero esatto' }),
})

/** The boards' component state: which panel is open. */
const toBoardState = (panel: number) => Object.fromEntries([['i', panel]])

/** A computer board is one picture; a phone sheet is compared on its own. */
async function expectPanelToOverlay(options: {
  page: Page
  browser: Browser
  board: string
  panel: Locator
  state: number
  prepare: (mockup: Page) => Promise<void>
  /** A phone sheet that needs more than the taller controls. */
  drawnCss?: string
  widths?: Widths
}) {
  const { page, browser, board, panel, prepare, widths } = options
  const state = toBoardState(options.state)
  await settle(page)
  if (!isPhone(board)) {
    await expectBoard({
      page,
      browser,
      board,
      state,
      ...(widths && { widths }),
      // The board's panel stretches with the page; ours stays in the window.
      prepare: async (mockup) => {
        await mockup.addStyleTag({ content: STICKY_PANEL_CSS })
        await prepare(mockup)
      },
    })
    return
  }
  // A scrolling body is a layer of its own, and its text keeps the rounding it
  // was first drawn with: the sheet fits, so it is drawn without one.
  await page.addStyleTag({
    content: 'dialog * { overflow: visible !important }',
  })
  // `drawn` takes no promise: the relayout is sent before the shot, on the same
  // connection, and awaited after.
  const relayouts: Promise<void>[] = []
  await expectPartToOverlay({
    page,
    browser,
    board,
    label: board,
    state,
    live: panel,
    drawn: (mockup) => {
      relayouts.push(relayoutSelects(mockup))
      return mockup.locator('aside.dr:visible')
    },
    style: {
      live: '',
      drawn: options.drawnCss ?? PHONE_TARGETS_CSS,
    },
  })
  await Promise.all(relayouts)
}

/** A phone board on its own, to measure what its sheet draws. */
async function openSheet(browser: Browser, board: string, panel: number) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    baseURL: test.info().project.use.baseURL ?? '',
  })
  const mockup = await context.newPage()
  await openMockupFrame(mockup, `cms/${board}`, 0, {
    state: toBoardState(panel),
  })
  await mockup.addStyleTag({ content: PHONE_TARGETS_CSS })
  return mockup
}

const openSources = (page: Page, board: string) =>
  openScreen(page, board, '/cms/fonti', {
    'metrics:getSourcesOverview': SOURCES,
  })

for (const board of ['Fonti', 'TFonti']) {
  test(`Fonti matches ${board}`, async ({ ownerPage, browser }) => {
    await openSources(ownerPage, board)
    await expect(ownerPage.getByText('9.987')).toBeVisible()

    await expectBoard({
      page: ownerPage,
      browser,
      board,
      // The board's first state has the detail open; the page opens closed.
      state: toBoardState(-1),
      prepare: writeFontiTexts,
      widths: toSeparatorWidths(ownerPage),
    })
  })
}

for (const board of ['Fonti', 'TFontiD']) {
  test(`a source's detail matches ${board}`, async ({ ownerPage, browser }) => {
    await openSources(ownerPage, board)
    await ownerPage
      .getByRole('button', { name: /SDK e-receipts.*ereceipts-js-sdk/ })
      .click()
    const panel = toPanel(ownerPage, board, '9.987')
    // The sheet is shot on its own, with no text to write into the board:
    // the board's two longer lines are written into the screen instead.
    if (isPhone(board)) {
      await panel
        .getByRole('heading', { name: '9.987' })
        .evaluate((title) => (title.textContent = '9.987 download'))
      await panel
        .getByText('SDK e-receipts', { exact: true })
        .evaluate(
          (line) => (line.textContent = 'SDK e-receipts · nell’ultimo anno'),
        )
    }

    await expectPanelToOverlay({
      page: ownerPage,
      browser,
      board,
      panel,
      state: 0,
      ...(!isPhone(board) && { widths: toSeparatorWidths(ownerPage) }),
      prepare: async (mockup) => {
        await writeFontiTexts(mockup)
        await writeBoardTexts(mockup, [
          ['9.987 download', '9.987'],
          ['SDK e-receipts · nell’ultimo anno', 'SDK e-receipts'],
        ])
      },
    })
  })
}

for (const board of ['FontiConteggio', 'TFontiConteggio']) {
  test(`a manual count matches ${board}`, async ({ ownerPage, browser }) => {
    await openSources(ownerPage, board)
    await ownerPage.getByRole('button', { name: /LECO.*Conteggio del/ }).click()
    const panel = toPanel(ownerPage, board, '750+')
    await panel.getByRole('spinbutton', { name: /Valore contato/ }).fill('750')
    // Kept from today's screen, on no board: taken off the picture.
    await panel
      .getByText('Nei testi')
      .locator('xpath=../../..')
      .evaluate((list: HTMLElement) => (list.style.display = 'none'))

    // The last count, in full, is wanted: the row cuts it and the board's
    // panel does not say it.
    for (const term of ['Contato il', 'Ultima prova']) {
      await panel
        .getByText(term, { exact: true })
        .locator('xpath=..')
        .evaluate((fact) => (fact.style.display = 'none'))
    }
    // The date keeps its calendar, wanted: the board's field has none.
    await ownerPage.addStyleTag({ content: DATE_ICON_CSS })
    if (isPhone(board)) {
      await panel
        .getByRole('heading', { name: '750+' })
        .evaluate((title) => (title.textContent = '750+ file di test'))
    }

    await expectPanelToOverlay({
      page: ownerPage,
      browser,
      board,
      panel,
      state: 1,
      ...(!isPhone(board) && { widths: toSeparatorWidths(ownerPage) }),
      prepare: async (mockup) => {
        await writeFontiTexts(mockup)
        await writeBoardTexts(mockup, [['750+ file di test', '750+']])
      },
    })
  })
}

for (const board of ['FontiNuova', 'TFontiNuova']) {
  test(`a new source matches ${board}`, async ({ ownerPage, browser }) => {
    await openSources(ownerPage, board)
    await ownerPage.getByRole('button', { name: 'Nuova fonte' }).click()
    const panel = toPanel(ownerPage, board, 'Nuova fonte')
    await panel.getByLabel(/Cosa misura/).fill('Download di un pacchetto')
    await panel.getByLabel(/Chiave/).fill('nuovo-pacchetto')
    await panel.getByLabel(/Pacchetto npm/).fill('@nome/pacchetto')

    await expectPanelToOverlay({
      page: ownerPage,
      browser,
      board,
      panel,
      state: 2,
      ...(!isPhone(board) && { widths: toSeparatorWidths(ownerPage) }),
      prepare: writeFontiTexts,
      drawnCss: PHONE_CAPPED_SHEET_CSS,
    })
  })
}

/** "✓ Salvato · 14:32": a real write, on a check the stub shows switched off. */
async function saveOneChoice(page: Page, board: string) {
  await stubConvexQueries(page, {
    ...SHELL_DATA,
    'rules:getRulesOverview': {
      ...RULES,
      checks: RULES.checks.map((check) =>
        check.key === 'translation-coverage'
          ? toRule(check.key, 'warn', false)
          : check,
      ),
    },
  })
  await openForBoard(page, board, '/cms/regole')
  // Turning it on writes the default the backend already has.
  await page.getByRole('switch', { name: /Traduzioni/ }).click()
  await expect(page.getByText('Salvato · 14:32')).toBeVisible()
}

for (const board of ['Regole', 'TRegole']) {
  test(`Regole matches ${board}`, async ({ ownerPage, browser }) => {
    await openScreen(ownerPage, board, '/cms/regole', {
      'rules:getRulesOverview': RULES,
    })
    await expect(ownerPage.getByText('8 salvati')).toBeVisible()
    // With nothing typed the two buttons are off; the board draws them on.
    await ownerPage.getByLabel('Termine', { exact: true }).fill('esempio')
    await settle(ownerPage)
    // Kept from today's screen, on no board: taken off the picture.
    await ownerPage
      .getByRole('listitem')
      .filter({ hasText: 'Segnalare frasi da verificare' })
      .evaluate((item: HTMLElement) => (item.style.display = 'none'))

    await expectBoard({
      page: ownerPage,
      browser,
      board,
      widths: {
        live: ownerPage.locator('main .astryx-selector'),
        drawn: (mockup) => mockup.locator('select'),
      },
      // No save has happened yet, so no time to show.
      prepare: async (mockup) => {
        await mockup.getByLabel('Termine').fill('esempio')
        await mockup.getByLabel('Termine').blur()
        await mockup
          .getByText('Salvato · 14:32')
          .evaluate((saved: HTMLElement) => (saved.style.display = 'none'))
      },
    })
  })
}

test('a saved rule says when', async ({ ownerPage }) => {
  await ownerPage.clock.setFixedTime(TODAY)
  await saveOneChoice(ownerPage, 'Regole')
})

const openTranslationsScreen = (page: Page, board: string) =>
  openScreen(page, board, '/cms/traduzioni', {
    'translations:getOverview': OVERVIEW,
    'translations:listGlossaryTerms': GLOSSARY,
    'translations:getDocument': DOCUMENT,
    'ai:getStatus': {
      isConfigured: true,
      budgetUsd: 10,
      spentUsd: 0,
      pendingCount: 1,
      requestCount: 1,
    },
    'ai:listSuggestions': (args: { target: { field: string } }) =>
      args.target.field === 'summary' ? [SUGGESTION] : [],
  })

const writeDocumentTexts = async (mockup: Page) => {
  await writeBoardTexts(mockup, [
    // The stub's document has one text left, in a field the CMS can name.
    ['Nota · 2 testi da rivedere', 'Nota · 1 testo da rivedere'],
    ['Paragrafo 2', 'Sommario'],
  ])
  await mockup.evaluate(() => {
    const first = document.querySelector<HTMLElement>('aside .act > button')
    if (first) first.style.visibility = 'hidden'
    const box = document.querySelector('aside .db section.grey')
    const mark = box?.querySelector('svg')?.outerHTML
    if (!box || !mark) {
      throw new Error('the board has no assistant box')
    }
    box.insertAdjacentHTML(
      'beforeend',
      `<div class="stack" style="gap:4px"><p class="k">Proposta pronta: decidi tu.</p><p class="k">sonnet-5-5 · costo stimato 0,01\u00a0USD</p></div><button class="btn" style="background:#fff;align-self:flex-start">${mark.replace('width="18" height="18"', 'width="16" height="16"')}Traduci dall’italiano</button><div class="stack" style="gap:4px"><p class="k">Non aggiunge numeri: se servono, li prende dalle Fonti. Ogni modifica resta in bozza finché non pubblichi.</p><p class="k">Questo mese 0,00\u00a0USD su 10,00\u00a0USD</p></div>`,
    )
  })
}

for (const board of ['Traduzioni', 'TTraduzioni']) {
  test(`Traduzioni matches ${board}`, async ({ ownerPage, browser }) => {
    await openTranslationsScreen(ownerPage, board)
    await expect(ownerPage.getByText('4 termini')).toBeVisible()
    // The phone's list holding the glossary's row, as in `readFrame`.
    let shown: Awaited<ReturnType<typeof readFrame>> | undefined
    if (isPhone(board)) {
      const list = ownerPage
        .locator('main ul')
        .filter({ hasText: 'Glossario del sito' })
      await waitForEntrances(ownerPage)
      shown = await readFrame(list, ownerPage.locator('body'))
      await squareCorners(list)
    }

    await expectBoard({
      page: ownerPage,
      browser,
      board,
      state: toBoardState(-1),
      // The board rings a cell even with nothing open.
      prepare: async (mockup) => {
        await mockup
          .getByRole('button', { name: /Review agenti, EN/ })
          .evaluate((cell: HTMLElement) => {
            cell.style.outline = 'none'
          })
        if (shown) {
          const drawn = mockup
            .locator('.row')
            .filter({ hasText: 'Glossario del sito' })
          expect(await readFrame(drawn, mockup.locator('body'))).toEqual(shown)
          await squareCorners(drawn)
        }
      },
    })
  })
}

for (const board of ['Traduzioni']) {
  test(`a translated document matches ${board}`, async ({
    ownerPage,
    browser,
  }) => {
    await openTranslationsScreen(ownerPage, board)
    await ownerPage.getByRole('button', { name: /Review agenti in EN/ }).click()
    const panel = toPanel(ownerPage, board, 'Review agenti · EN')
    await expect(panel.getByRole('textbox', { name: 'Inglese' })).toHaveCount(2)
    // The board's button is on for a reviewed text; the screen keeps it off,
    // as today: out of both pictures.
    await panel
      .getByRole('button', { name: 'Segna come rivista: Titolo' })
      .evaluate((button: HTMLElement) => (button.style.visibility = 'hidden'))
    if (isPhone(board)) {
      await panel
        .getByText('Nota · 1 testo da rivedere')
        .evaluate((line) => (line.textContent = 'Nota · 2 testi da rivedere'))
      await panel
        .getByText('Sommario', { exact: true })
        .evaluate((name) => (name.textContent = 'Paragrafo 2'))
    }
    // The assistant loads on its own.
    await expect(panel.getByRole('button', { name: 'Accetta' })).toBeVisible()

    await expectPanelToOverlay({
      page: ownerPage,
      browser,
      board,
      panel,
      state: 0,
      // With the assistant's box the text outgrows the panel: it scrolls, as ours.
      prepare: async (mockup) => {
        await mockup.addStyleTag({
          content: 'aside.dr .db { min-height: 0; overflow: auto }',
        })
        await writeDocumentTexts(mockup)
      },
    })
  })
}

/**
 * The phone sheet piece by piece: its height is a fraction, which a sheet shot
 * whole draws a pixel off here and there.
 */
test('a translated document matches TTraduzioniD', async ({
  ownerPage,
  browser,
}) => {
  const board = 'TTraduzioniD'
  await openTranslationsScreen(ownerPage, board)
  await ownerPage.getByRole('button', { name: /Review agenti in EN/ }).click()
  const panel = toPanel(ownerPage, board, 'Review agenti · EN')
  const title = panel.getByRole('region', { name: 'Titolo' })
  const summary = panel.getByRole('region', { name: 'Sommario' })
  await expect(summary.getByRole('textbox')).toBeVisible()
  // The assistant's box loads on its own and moves what is under it.
  await expect(summary.getByRole('button', { name: 'Accetta' })).toBeVisible()
  // The sheet has no text to write into the board: the screen says its words.
  await panel
    .getByText('Nota · 1 testo da rivedere')
    .evaluate((line) => (line.textContent = 'Nota · 2 testi da rivedere'))
  await summary
    .getByText('Sommario', { exact: true })
    .evaluate((name) => (name.textContent = 'Paragrafo 2'))
  await settle(ownerPage)

  const head = panel
    .getByRole('heading', { name: 'Review agenti · EN' })
    .locator('xpath=../..')
  const foot = panel
    .getByRole('button', { name: 'Segna tutto come rivisto' })
    .locator('xpath=..')
  // The gaps between the pieces are not compared: a field also holds a status
  // line the board does not draw, so the sheet's heights differ.
  const pieces = [
    ['head', head, 'aside .dh'],
    [
      'title-name',
      title.locator(':scope > *').nth(0),
      'aside .db>section>.spl',
    ],
    ['title-source', title.locator(':scope > *').nth(1), 'aside .db>section>p'],
    [
      'title-text',
      title.locator(':scope > *').nth(2),
      'aside .db>section>label',
    ],
    [
      'summary-name',
      summary.locator(':scope > *').nth(0),
      'aside .db>section>.spl >> nth=1',
    ],
    [
      'summary-source',
      summary.locator(':scope > *').nth(1),
      'aside .db>section>p >> nth=1',
    ],
    [
      'summary-text',
      summary.locator(':scope > *').nth(2),
      'aside .db>section>label >> nth=1',
    ],
    [
      'summary-assistant',
      summary.locator(':scope > :nth-last-child(2)'),
      'aside .db>section>section.grey',
    ],
    [
      'summary-actions',
      summary.locator(':scope > :last-child'),
      'aside .db>section>.act >> nth=1',
    ],
    ['foot', foot, 'aside .df'],
  ] as const
  // The close cross is antialiased differently at the same place: checked
  // here, left out of the head's picture.
  const copy = await openSheet(browser, board, 0)
  expect(await readAll(head.locator('svg'), head)).toEqual(
    await readAll(
      copy.locator('aside .dh svg'),
      copy.locator('aside .dh').first(),
    ),
  )
  await copy.context().close()
  const noCross = 'svg { visibility: hidden }'

  // `drawn` takes no promise: the words are sent before the shot, as above.
  const written: Promise<void>[] = []
  for (const [name, live, drawn] of pieces) {
    await expectPartToOverlay({
      ...(name === 'head' && { style: { live: noCross, drawn: noCross } }),
      page: ownerPage,
      browser,
      board,
      label: `${board}-${name}`,
      state: toBoardState(0),
      live,
      drawn: (mockup) => {
        if (name === 'summary-assistant') {
          written.push(writeDocumentTexts(mockup))
        }
        return mockup.locator(drawn).first()
      },
    })
  }
  await Promise.all(written)
})

for (const board of ['TraduzioniGlossario', 'TTraduzioniGlossario']) {
  test(`the glossary matches ${board}`, async ({ ownerPage, browser }) => {
    await openTranslationsScreen(ownerPage, board)
    await ownerPage.getByRole('button', { name: /Glossario del sito/ }).click()
    const panel = toPanel(ownerPage, board, 'Glossario del sito')
    await panel.getByRole('combobox', { name: 'Regola' }).click()
    await ownerPage.getByRole('option', { name: 'Traduzioni' }).click()
    for (const [label, value] of GLOSSARY_FORM) {
      await panel.getByRole('textbox', { name: label }).fill(value)
    }

    // The rounded corners of the phone's list, which `overflow: hidden`
    // antialiases a shade differently: squared on both, after its box, radius
    // and border are checked to be the same.
    let drawnCss = PHONE_TARGETS_CSS
    if (isPhone(board)) {
      const copy = await openSheet(browser, board, 1)
      const terms = panel.locator('ul')
      expect(await readFrame(terms, panel)).toEqual(
        await readFrame(
          copy.locator('aside.dr:visible .list'),
          copy.locator('aside.dr:visible'),
        ),
      )
      await copy.context().close()
      await squareCorners(terms)
      drawnCss += ' aside .list { border-radius: 0 !important }'
    }

    await expectPanelToOverlay({
      page: ownerPage,
      browser,
      board,
      panel,
      state: 1,
      drawnCss,
      // The computer board keeps the ring of a document no longer open: one
      // panel at a time, so with the glossary open no cell is the open one.
      prepare: async (mockup) => {
        await mockup.addStyleTag({
          content: 'button { outline: 0 !important }',
        })
      },
    })
  })
}
