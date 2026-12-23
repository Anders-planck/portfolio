import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { test } from './cms-test'
import {
  BOARD_PAGE_DRAFT,
  BOARD_PROFILE_DRAFT,
  stubSiteBoard,
  writeTouchFields,
} from './sito-boards'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'

/** Pagine e capitoli against Pagine, TPagine and TPagineD. */

async function openBoard(page: Page, board: string) {
  await stubSiteBoard(
    page,
    {},
    { page: BOARD_PAGE_DRAFT, profile: BOARD_PROFILE_DRAFT },
  )
  await openForBoard(page, board, '/cms/pagine')
  await expect(page.getByText('Salvato · 14:32')).toBeVisible()
  await expect(page.getByText('4 modifiche in bozza.')).toBeVisible()
}

async function openChapter(page: Page, name: string) {
  await page
    .getByRole('list', { name: 'Capitoli della home' })
    .getByRole('button', { name })
    .click()
  // The boards draw no row under the pointer.
  await page.mouse.move(0, 0)
}

/**
 * The board draws the scroll weight on its own scale; ours is the backend's,
 * 1 to 100 (`SCROLL_SHARE_LIMITS`).
 */
async function writeScrollWeight(mockup: Page) {
  await mockup.locator('input[type=range]').evaluateAll((ranges) => {
    for (const range of ranges as HTMLInputElement[]) {
      const weight = range.closest('label')?.querySelector('.mono')?.textContent
      range.min = '1'
      range.max = '100'
      range.value = weight ?? ''
    }
  })
}

test('Pagine, with Lavori open', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'Pagine')
  await openChapter(ownerPage, 'Lavori')

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'Pagine',
    prepare: writeScrollWeight,
  })
})

test('Pagine, with the panel closed', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'Pagine')

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'Pagine',
    label: 'Pagine-chiuso',
    // eslint-disable-next-line id-length
    state: { i: -1 },
  })
})

test('TPagine', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'TPagine')

  await expectToOverlayCmsBoard({ page: ownerPage, browser, board: 'TPagine' })
})

test('TPagineD', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'TPagineD')
  await openChapter(ownerPage, 'Lavori')

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'TPagineD',
    prepare: async (mockup) => {
      await writeScrollWeight(mockup)
      await writeTouchFields(mockup)
    },
  })
})
