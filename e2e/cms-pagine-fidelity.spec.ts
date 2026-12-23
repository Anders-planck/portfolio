/* eslint-disable id-length -- A screenshot's clip is in x and y. */
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { test } from './cms-test'
import {
  BOARD_PAGE_DRAFT,
  BOARD_PROFILE_DRAFT,
  readSliderDrawing,
  type SliderDrawing,
  stubSiteBoard,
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
  const control = await ownerPage
    .locator('.astryx-slider-control')
    .boundingBox()
  // The field's box: the control is 2px wider on each side and 44px high.
  const strip = toSliderStrip({
    x: (control?.x ?? 0) + 2,
    y: (control?.y ?? 0) + 10,
    width: (control?.width ?? 0) - 4,
  })
  const live = await readSliderDrawing(ownerPage, strip)
  let drawn: SliderDrawing | undefined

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
    },
    // Only the slider's track and thumb, on the phone board alone: Chromium
    // paints a native range on whole pixels, the theme's slider sits where
    // its share of the width falls, at a fraction (66 pixels differ, at the
    // thumb's edge and the left cap). The numbers below replace them.
    masks: [
      { left: strip.x, top: strip.y, width: strip.width, height: strip.height },
    ],
  })

  expectSameSlider(live, drawn)
})

/** Page against board: under 1px apart, the same three colours. */
function expectSameSlider(
  live: SliderDrawing,
  drawn: SliderDrawing | undefined,
) {
  const parts = [
    'trackLeft',
    'trackRight',
    'trackHeight',
    'thumbHeight',
    'thumbCenter',
  ] as const
  for (const part of parts) {
    expect(Math.abs(live[part] - (drawn?.[part] ?? 0)), part).toBeLessThan(1)
  }
  expect(live.fillColor).toEqual(drawn?.fillColor)
  expect(live.trackColor).toEqual(drawn?.trackColor)
  expect(live.thumbColor).toEqual(drawn?.thumbColor)
}
