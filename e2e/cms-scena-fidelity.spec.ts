/* eslint-disable id-length -- The boards' own state is `i`. */
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { test } from './cms-test'
import {
  BOARD_PAGE_DRAFT,
  BOARD_SCENE_DRAFT,
  BOARD_SCENE_PROJECTS,
  stubSiteBoard,
  writeTouchFields,
} from './sito-boards'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'

/** Scena 3D against Scena, ScenaMovimento and their phone boards. */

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
  })
})

test('TScena', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'TScena')

  await expectToOverlayCmsBoard({ page: ownerPage, browser, board: 'TScena' })
})

for (const [board, row] of [
  ['TScenaD', 'Backend'],
  ['TScenaMovimento', 'Movimento per capitolo'],
] as const) {
  test(board, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, board)
    await openRow(ownerPage, row)

    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board,
      prepare: writeTouchFields,
    })
  })
}
