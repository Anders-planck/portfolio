/* eslint-disable id-length -- The boards' own state is `i`. */
import type { Page } from '@playwright/test'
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
} from './sito-boards'
import { waitForStillness } from './stillness.fixture'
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
 * against its own value. A piece takes no mask: there both sides hide them.
 */
const HIDDEN_SLIDERS = {
  live: '.astryx-slider-control { visibility: hidden }',
  drawn: 'aside input[type=range] { visibility: hidden }',
}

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
      masks: (live?.boxes ?? []).map((box) => {
        const { x, y, width, height } = toSliderStrip(box)
        return { left: x, top: y, width, height }
      }),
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

for (const [board, row] of [
  ['TScenaD', 'Backend'],
  ['TScenaMovimento', 'Movimento per capitolo'],
] as const) {
  test(board, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, board)
    await openRow(ownerPage, row)
    const hasSliders = board === 'TScenaMovimento'
    const live = hasSliders ? await readLiveSliders(ownerPage) : undefined
    let drawnSliders: Awaited<ReturnType<typeof readDrawnSliders>> = []

    // The sheet alone: the page under it scrolls past the board's screen.
    await expectPartToOverlay({
      page: ownerPage,
      browser,
      board,
      label: board,
      live: ownerPage.getByRole('dialog'),
      drawn: (mockup) => mockup.locator('.sheet .dr'),
      prepare: async (mockup) => {
        await writeChapterName(mockup)
        await relayoutSelects(mockup)
        if (hasSliders) {
          await writeSliderShares(mockup, toDisciplineShares())
          drawnSliders = await readDrawnSliders(mockup)
        }
      },
      // The boards' phone fields are 40px; ours are 44px under a finger. The
      // piece is pinned before they grow: TScenaD's sheet takes its content's height
      // again; TScenaMovimento's fills the screen, so its middle scrolls, as
      // the page's does.
      style: {
        live: hasSliders ? HIDDEN_SLIDERS.live : '',
        drawn:
          '.ph input.in, .ph select.in { min-height: 44px }' +
          (hasSliders
            ? '.sheet .dr > .db { flex: 1 1 0; min-height: 0; overflow: hidden }' +
              HIDDEN_SLIDERS.drawn
            : '.sheet .dr { height: auto !important }'),
      },
    })
    if (live !== undefined) {
      expectDisciplineSliders(live, drawnSliders)
    }
  })
}
