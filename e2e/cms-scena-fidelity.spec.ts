/* eslint-disable id-length -- The boards' own state is `i`. */
import type { Browser, Page } from '@playwright/test'
import { expect } from '@playwright/test'

// eslint-disable-next-line boundaries/dependencies -- The sliders' limits are the server's own.
import { SCENE_LIMITS } from '../convex/model/content/scene'
import { test } from './cms-test'
import {
  BOARD_PAGE_DRAFT,
  BOARD_SCENE_DRAFT,
  BOARD_SCENE_PROJECTS,
  expectSameSlider,
  expectThumbAtShare,
  readSliderBoxes,
  readSliderDrawing,
  relayoutSelects,
  stubSiteBoard,
  toSliderShare,
  toSliderStrip,
  writeSliderShares,
  writeTouchFields,
} from './sito-boards'
import { waitForStillness } from './stillness.fixture'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'
import { FREEZE_MOTION_CSS, openMockupFrame } from './visual/mockup-page'
import { expectFramesToOverlay } from './visual/page-fidelity'
import { PHONE } from './visual/phone-board'
import type { MaskedArea } from './visual/pixel-diff'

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

/** The strips of the live sliders, left out of the pictures. */
function toSliderMasks(
  boxes: Awaited<ReturnType<typeof readSliderBoxes>> = [],
) {
  return boxes.map((box) => {
    const { x, y, width, height } = toSliderStrip(box)
    return { left: x, top: y, width, height }
  })
}

/** Discipline's sliders as the draft has them, in the order of the panel. */
function toDisciplineShares() {
  const motion = BOARD_SCENE_DRAFT.fields.chapterMotion[1]
  return [
    toSliderShare(motion?.turnDeg ?? 0, SCENE_LIMITS.turnDeg),
    toSliderShare(motion?.scale ?? 0, SCENE_LIMITS.scale),
    toSliderShare(motion?.stageOffset.xRem ?? 0, SCENE_LIMITS.stageOffsetRem),
    toSliderShare(motion?.stageOffset.yRem ?? 0, SCENE_LIMITS.stageOffsetRem),
  ]
}

/**
 * Chromium paints a native range on whole pixels, the theme's slider sits
 * where its share of the width falls, at a fraction: the strips are left out
 * of the pictures, and each slider is measured instead, against the board and
 * against its own value.
 */
async function readLiveSliders(page: Page) {
  // A sheet still sliding in reads as something else.
  await waitForStillness(page)
  const boxes = await readSliderBoxes(page)
  const drawings = []
  for (const box of boxes) {
    drawings.push(await readSliderDrawing(page, toSliderStrip(box)))
  }
  return { boxes, drawings }
}

async function readDrawnSliders(mockup: Page) {
  const drawings = []
  for (const range of await mockup.locator('aside input[type=range]').all()) {
    const box = await range.boundingBox()
    drawings.push(
      await readSliderDrawing(
        mockup,
        toSliderStrip(box ?? { x: 0, y: 0, width: 0 }),
      ),
    )
  }
  return drawings
}

function expectDisciplineSliders(
  live: Awaited<ReturnType<typeof readLiveSliders>>,
  drawn: Awaited<ReturnType<typeof readDrawnSliders>>,
) {
  const shares = toDisciplineShares()
  expect(live.drawings).toHaveLength(shares.length)
  for (const [index, drawing] of live.drawings.entries()) {
    expectSameSlider(drawing, drawn[index])
    const box = live.boxes[index]
    expectThumbAtShare(drawing, box ?? { x: 0, width: 0 }, shares[index] ?? 0)
  }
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
    const hasSliders = label === 'ScenaMovimento'
    const live = hasSliders ? await readLiveSliders(ownerPage) : undefined
    let drawn: Awaited<ReturnType<typeof readDrawnSliders>> = []

    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board: label,
      state: { i: state },
      prepare: async (mockup) => {
        await writeChapterName(mockup)
        await relayoutSelects(mockup)
        if (hasSliders) {
          await writeSliderShares(mockup, toDisciplineShares())
          drawn = await readDrawnSliders(mockup)
        }
      },
      masks: toSliderMasks(live?.boxes),
    })
    if (live !== undefined) {
      expectDisciplineSliders(live, drawn)
    }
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

/**
 * A phone sheet as the screen shows it, veil and page included: the board's
 * footer sticks to the window as ours does, so nothing of the board is sized
 * by hand. `expectToOverlayCmsBoard` pictures the whole page instead, and
 * this page goes on under the sheet.
 */
async function expectSheetScreenToOverlay(
  { page, browser }: { page: Page; browser: Browser },
  board: string,
  prepare: (mockup: Page) => Promise<void>,
  masks: MaskedArea[],
) {
  await page.addStyleTag({ content: FREEZE_MOTION_CSS })
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })
  const liveShot = await page.screenshot()
  const viewport = page.viewportSize()
  const context = await browser.newContext({
    ...PHONE,
    ...PHONE.contextOptions,
    ...(viewport && { viewport }),
  })
  const shootMockup = async () => {
    const mockup = await context.newPage()
    await openMockupFrame(mockup, `cms/${board}`, 0, {})
    await prepare(mockup)
    return mockup.screenshot()
  }
  await expectFramesToOverlay({
    context,
    label: board,
    liveShot,
    mockupShot: await shootMockup(),
    shootMockup,
    masks,
  })
}

for (const [board, row] of [
  ['TScenaD', 'Backend'],
  ['TScenaMovimento', 'Movimento per capitolo'],
] as const) {
  test(board, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, board)
    await openRow(ownerPage, row)
    await waitForStillness(ownerPage)
    const live =
      board === 'TScenaMovimento' ? await readLiveSliders(ownerPage) : undefined
    let drawn: Awaited<ReturnType<typeof readDrawnSliders>> = []

    await expectSheetScreenToOverlay(
      { page: ownerPage, browser },
      board,
      async (mockup) => {
        await writeChapterName(mockup)
        await relayoutSelects(mockup)
        await writeTouchFields(mockup)
        if (live !== undefined) {
          await writeSliderShares(mockup, toDisciplineShares())
          drawn = await readDrawnSliders(mockup)
        }
      },
      toSliderMasks(live?.boxes),
    )
    if (live !== undefined) {
      expectDisciplineSliders(live, drawn)
    }
  })
}
