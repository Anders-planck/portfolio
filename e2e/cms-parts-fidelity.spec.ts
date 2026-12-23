import type { Page } from '@playwright/test'

import { test } from './cms-test'
import { expectPartToOverlay, openForBoard } from './visual/cms-board'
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
