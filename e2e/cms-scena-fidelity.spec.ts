/* eslint-disable id-length -- The boards' own state is `i`. */
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { test } from './cms-test'
import {
  BOARD_PAGE_DRAFT,
  BOARD_SCENE_DRAFT,
  BOARD_SCENE_PROJECTS,
  stubSiteBoard,
} from './sito-boards'
import {
  expectPartToOverlay,
  expectToOverlayCmsBoard,
  openForBoard,
} from './visual/cms-board'

/** Scena 3D against Scena, ScenaMovimento and their phone boards. */

/**
 * The panel's chapters are named as the page names them: the boards shorten
 * "Discipline" there, and only there, to fit six across.
 */
async function writeChapterName(mockup: Page) {
  // The arrows of the behaviour rows are not in Figtree: the drawing falls back
  // to "-apple-system" and the theme to "system-ui", two names for one face
  // that a headless browser draws differently.
  await mockup.addStyleTag({
    content: '.th { font-family: Figtree, system-ui, sans-serif }',
  })
  await mockup
    .getByRole('button', { name: 'Discipl.', exact: true })
    .evaluateAll((buttons) => {
      for (const button of buttons) {
        button.textContent = 'Discipline'
      }
    })
}

async function openBoard(page: Page, board: string) {
  await stubSiteBoard(
    page,
    { 'projects:listChoices': BOARD_SCENE_PROJECTS },
    { scene: BOARD_SCENE_DRAFT, page: BOARD_PAGE_DRAFT },
  )
  await openForBoard(page, board, '/cms/scena')
  await expect(page.getByText('Salvato · 14:32')).toBeVisible()
  await expect(page.getByText('4 modifiche in bozza.')).toBeVisible()
}

async function openRow(page: Page, name: string) {
  await page.getByRole('button', { name }).first().click()
  // The boards draw no row under the pointer.
  await page.mouse.move(0, 0)
}

for (const [label, row, state] of [
  ['Scena', 'Backend', 1],
  ['ScenaMovimento', 'Movimento per capitolo', 4],
] as const) {
  test(`${label}, with its panel open`, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, label)
    await openRow(ownerPage, row)

    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board: label,
      state: { i: state },
      prepare: writeChapterName,
    })
  })
}

test('Scena, with the panel closed', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'Scena')

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'Scena',
    label: 'Scena-chiuso',
    state: { i: -1 },
    prepare: writeChapterName,
  })
})

test('TScena', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'TScena')

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'TScena',
    prepare: writeChapterName,
  })
})

for (const [board, row] of [
  ['TScenaD', 'Backend'],
  ['TScenaMovimento', 'Movimento per capitolo'],
] as const) {
  test(board, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, board)
    await openRow(ownerPage, row)

    // The sheet alone: the page under it scrolls past the board's screen.
    await expectPartToOverlay({
      page: ownerPage,
      browser,
      board,
      label: board,
      live: ownerPage.getByRole('dialog'),
      drawn: (mockup) => mockup.locator('.sheet .dr'),
      // The boards' phone fields are 40px; ours are 44px under a finger.
      style: {
        live: '',
        drawn:
          '.ph input.in, .ph select.in { min-height: 44px }' +
          // "Discipl." again, where `writeChapterName` cannot reach.
          '.sheet .seg button:nth-child(2) { font-size: 0; gap: 0 }' +
          '.sheet .seg button:nth-child(2)::after ' +
          "{ content: 'Discipline'; font-size: 13px }" +
          // The sheet was measured with 40px fields, before this style.
          (board === 'TScenaD'
            ? // It takes its content's height again.
              '.sheet .dr { height: auto !important }'
            : // It fills the screen: its middle scrolls, as the page's does.
              '.sheet .dr > .db { flex: 1 1 0; min-height: 0; overflow: hidden }'),
      },
    })
  })
}
