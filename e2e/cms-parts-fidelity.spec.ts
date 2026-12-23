import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import {
  expectPartToOverlay,
  expectSheetTopToOverlay,
  openForBoard,
} from './visual/cms-board'
import { stubConvexQueries } from './visual/convex-stub'

/**
 * The shared parts whose screens the next tickets build, against the boards of
 * those screens: the section rows (open, hovered), the panel's head, fields
 * and foot (Progetto) and the confirmation (ProgettiElimina), on the reference
 * page /cms/parti, which says the boards' words.
 */

const SHELL_DATA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
}

const blank = (all: string, kept: string) =>
  `${all} { visibility: hidden } ${kept}, ${kept} * { visibility: visible }`

/** The boards name their open section `i`. */
// eslint-disable-next-line id-length
const toBoardState = (section: number) => ({ i: section })

async function openParts(page: Page, board: string) {
  await stubConvexQueries(page, SHELL_DATA)
  await openForBoard(page, board, '/cms/parti')
  await page.getByRole('heading', { level: 1, name: 'Parti comuni' }).waitFor()
}

const list = (page: Page) =>
  page.getByRole('list', { name: 'Sezioni del progetto' })

const openScheda = (page: Page) =>
  list(page)
    .getByRole('button', { name: /^Scheda/ })
    .click()

test('the rows with one open and one hovered match Progetto', async ({
  ownerPage,
  browser,
}) => {
  await openParts(ownerPage, 'Progetto')
  await openScheda(ownerPage)
  await expectPartToOverlay({
    page: ownerPage,
    browser,
    board: 'Progetto',
    label: 'Progetto-rows',
    state: toBoardState(0),
    live: list(ownerPage),
    hovered: list(ownerPage).getByRole('button', { name: /^Numeri/ }),
    drawn: (mockup) => mockup.locator('.list').first(),
    // Hovering the board's second row, as here.
    style: {
      live: '',
      drawn: '.lr .list > :nth-child(2) { background: #fafafa }',
    },
  })
})

test('the rows on a phone match TProgetto', async ({ ownerPage, browser }) => {
  await openParts(ownerPage, 'TProgetto')

  await expectPartToOverlay({
    page: ownerPage,
    browser,
    board: 'TProgetto',
    label: 'TProgetto-rows',
    state: toBoardState(-1),
    live: list(ownerPage),
    drawn: (mockup) => mockup.locator('.list').first(),
  })
})

for (const board of ['Progetto', 'TProgettoD']) {
  test(`the panel matches ${board}`, async ({ ownerPage, browser }) => {
    await openParts(ownerPage, board)
    await openScheda(ownerPage)
    // Phone: the sheet; computer: the column.
    const panel = ownerPage.getByRole(
      board === 'Progetto' ? 'complementary' : 'dialog',
      {
        name: 'Scheda',
      },
    )
    const head = panel
      .getByRole('heading', { name: 'Scheda' })
      .locator('xpath=../..')
    const foot = panel
      .getByRole('button', { name: 'Numeri' })
      .locator('xpath=..')
    // The pointer and the focus ring would light the close button.
    await ownerPage.mouse.move(0, 0)
    await ownerPage.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    })

    const pieces = [
      ['head', head, '.dh'],
      ['title', panel.locator('.astryx-field').nth(0), '.db > label >> nth=0'],
      [
        'summary',
        panel.locator('.astryx-field').nth(1),
        '.db > label >> nth=1',
      ],
      ['foot', foot, '.df'],
    ] as const
    for (const [name, live, drawn] of pieces) {
      await expectPartToOverlay({
        page: ownerPage,
        browser,
        board,
        label: `${board}-${name}`,
        state: toBoardState(0),
        live,
        drawn: (mockup) => mockup.locator(drawn),
        // Phone fields are 44px to the touch here, 40 on the board.
        ...(board === 'TProgettoD' && {
          style: { live: '', drawn: 'input.in { min-height: 44px }' },
        }),
      })
    }
  })
}

/** Each control against the first board that draws it, at 1440 and 390. */
const CONTROLS = [
  { name: 'switch-on', board: 'Pagine', drawn: '.sw[aria-checked="true"]' },
  { name: 'switch-off', board: 'Progetto', drawn: '.sw[aria-checked="false"]' },
  { name: 'locale', board: 'Pagine', drawn: '.hd .seg' },
  { name: 'switch-on', board: 'TPagineD', drawn: '.sw[aria-checked="true"]' },
  {
    name: 'switch-off',
    board: 'TProgettoD',
    drawn: '.sw[aria-checked="false"]',
  },
  { name: 'locale', board: 'TPagine', drawn: '.hd .seg' },
] as const

for (const { name, board, drawn } of CONTROLS) {
  test(`the ${name} control matches ${board}`, async ({
    ownerPage,
    browser,
  }) => {
    await openParts(ownerPage, board)
    const live = {
      'switch-on': ownerPage.locator('.astryx-switch[data-checked]').first(),
      'switch-off': ownerPage
        .locator('.astryx-switch:not([data-checked])')
        .first(),
      locale: ownerPage.getByRole('radiogroup', { name: 'Lingua' }),
    }[name]

    await expectPartToOverlay({
      page: ownerPage,
      browser,
      board,
      label: `${board}-${name}`,
      // Progetto draws its switches in its first panel.
      ...(name === 'switch-off' && { state: toBoardState(0) }),
      live,
      drawn: (mockup) => mockup.locator(drawn).first(),
    })
  })
}

test('the top of a phone sheet matches TProgettoD', async ({
  ownerPage,
  browser,
}) => {
  await openParts(ownerPage, 'TProgettoD')
  await openScheda(ownerPage)
  await ownerPage.getByRole('dialog').waitFor()

  await expectSheetTopToOverlay({
    page: ownerPage,
    browser,
    board: 'TProgettoD',
    label: 'TProgettoD-sheet',
    state: toBoardState(0),
  })
})

test('a list in a sheet keeps its height while the body scrolls', async ({
  ownerPage,
}) => {
  await openParts(ownerPage, 'TProgetto')
  await openScheda(ownerPage)
  const body = ownerPage
    .getByRole('dialog')
    .getByRole('textbox', { name: 'Titolo' })
    .first()
  await body.waitFor()

  // The page's own list, put in the scrolling body over content taller than it.
  const [before, after] = await list(ownerPage).evaluate((element) => {
    const scroller = [...document.querySelectorAll('dialog[open] *')].find(
      (node) => getComputedStyle(node).overflowY === 'auto',
    )
    if (!scroller) throw new Error('no scrolling body')
    const height = element.getBoundingClientRect().height
    const copy = element.cloneNode(true) as HTMLElement
    const tall = document.createElement('div')
    tall.style.cssText = 'flex: none; height: 2000px'
    scroller.append(copy, tall)
    return [height, copy.getBoundingClientRect().height]
  })

  expect(after).toBe(before)
})

// The boards draw the browser's own box, whose greys differ between macOS and
// Linux: the theme's is checked by its measures, not against a picture.
test('the checkbox is the boards’ native box', async ({ ownerPage }) => {
  await openParts(ownerPage, 'Progetto')
  const box = ownerPage.locator('.astryx-checkbox-indicator').first()

  await expect(box).toHaveCSS('width', '18px')
  await expect(box).toHaveCSS('height', '18px')
  await expect(box).toHaveCSS('border-radius', '2.5px')
  await expect(box).toHaveCSS('border-color', 'rgb(118, 118, 118)')
})

// The track stays 40 by 24, as the comparisons above see it.
test('a switch is 44px to the touch on a phone', async ({ ownerPage }) => {
  await openParts(ownerPage, 'TProgetto')
  const input = ownerPage.getByRole('switch', { name: 'Visibile' })

  await expect(input).toHaveCSS('width', '44px')
  await expect(input).toHaveCSS('height', '44px')
})

for (const board of ['ProgettiElimina', 'TProgettiElimina']) {
  test(`the confirmation matches ${board}`, async ({ ownerPage, browser }) => {
    await openParts(ownerPage, board)
    await ownerPage
      .getByRole('button', { name: 'Elimina il progetto senza titolo' })
      .click()
    const dialog = ownerPage.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Elimina il progetto' }).waitFor()
    await ownerPage.mouse.move(0, 0)
    await ownerPage.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    })

    await expectPartToOverlay({
      page: ownerPage,
      browser,
      board,
      label: board,
      live: dialog,
      isPinned: false,
      drawn: (mockup) => mockup.locator('.dlg > div'),
      // Only the dialog is compared: what its corners show is blanked.
      style: {
        live: `${blank('body *', 'dialog[open]')} body, dialog::backdrop { background: #fff }`,
        drawn: `${blank('body *', '.dlg')} body, .dlg { background: #fff }`,
      },
    })
  })
}
