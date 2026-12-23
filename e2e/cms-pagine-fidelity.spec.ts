/* eslint-disable id-length -- A screenshot's clip is in x and y. */
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

// eslint-disable-next-line boundaries/dependencies -- The slider's limits are the server's own.
import { SCROLL_SHARE_LIMITS } from '../convex/model/content/page'
import { test } from './cms-test'
import {
  BOARD_PAGE_DRAFT,
  BOARD_PROFILE_DRAFT,
  expectSameSelects,
  expectSameSlider,
  expectThumbAtShare,
  readSelectBoxes,
  readSliderDrawing,
  type SliderDrawing,
  stubSiteBoard,
  toBox,
  toSliderShare,
  toSliderStrip,
  writeTouchFields,
} from './sito-boards'
import { waitForStillness } from './stillness.fixture'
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

/** Lavori's weight in the boards' draft. */
const LAVORI_SHARE = 20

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
  await waitForStillness(ownerPage)
  const control = await toBox(ownerPage.locator('.astryx-slider-control'))
  // The field's box: the control is 2px wider on each side and 44px high.
  const strip = toSliderStrip({
    x: control.x + 2,
    y: control.y + 10,
    width: control.width - 4,
  })
  const thumb = await toBox(ownerPage.getByRole('slider'))
  const live = await readSliderDrawing(ownerPage, strip)
  let drawn: SliderDrawing | undefined
  const selects = await readSelectBoxes(ownerPage)
  let drawnSelects: typeof selects = []

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'TPagineD',
    prepare: async (mockup) => {
      await writeScrollWeight(mockup)
      await writeTouchFields(mockup)
      const box = await mockup.locator('aside input[type=range]').boundingBox()
      drawn = await readSliderDrawing(
        mockup,
        toSliderStrip(box ?? { x: 0, y: 0, width: 0 }),
      )
      drawnSelects = await readSelectBoxes(mockup)
    },
    // Only the slider's track and thumb, on the phone board alone: Chromium
    // paints a native range on whole pixels, the theme's slider sits where
    // its share of the width falls, at a fraction (66 pixels differ, at the
    // thumb's edge and the left cap). The numbers below replace them.
    masks: [
      { left: strip.x, top: strip.y, width: strip.width, height: strip.height },
    ],
  })

  expectSameSelects(selects, drawnSelects)
  expectSameSlider(live, drawn)
  // Lavori's weight in the draft, between the server's own limits.
  const share = toSliderShare(LAVORI_SHARE, SCROLL_SHARE_LIMITS)
  expectThumbAtShare(
    live,
    {
      x: control.x + 2,
      width: control.width - 4,
      thumb: thumb.x + thumb.width / 2,
    },
    share,
  )
})
