/* eslint-disable id-length -- The boards' own state is `i`. */
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

// eslint-disable-next-line boundaries/dependencies -- The sliders' limits are the server's own.
import { SCENE_LIMITS } from '../convex/model/content/scene'
import { test } from './cms-test'
import { relayoutSelects } from './relayout-selects'
import {
  BOARD_PAGE_DRAFT,
  BOARD_SCENE_DRAFT,
  BOARD_SCENE_PROJECTS,
  countSaves,
  expectSameSelects,
  expectSheetScreenToOverlay,
  expectSliders,
  readDrawnSliders,
  readLiveSliders,
  readSelectBoxes,
  stubSiteBoard,
  toSliderMasks,
  toSliderShare,
  writeRowMarkFont,
  writeSliderShares,
  writeTouchFields,
} from './sito-boards'
import { waitForStillness } from './stillness.fixture'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'

/** Scena 3D against Scena, ScenaMovimento and their phone boards. */

/**
 * The preview is Home's Block at five sixths, not the boards' own drawing: its
 * middle face is 12 by 20rem and `midrange` stands 800px away (the boards draw
 * 10 by 16 seen from 1100px).
 */
const SITE_DRAWING = {
  perspectivePx: '666.667px',
  heightPx: '266.667px',
  capTopPx: '53.333px',
  capLiftPx: '133.333px',
}

/** Each project's colour by name, and why it is not chosen here. */
function writeColorWords(mockup: Page) {
  return mockup.evaluate(
    (names) => {
      for (const title of document.querySelectorAll('.list .t > b')) {
        const project = title.nextElementSibling?.textContent ?? ''
        const name = names[project]
        if (title.textContent === 'Dal progetto' && name !== undefined) {
          title.textContent = `Dal progetto · ${name}`
          const note = document.createElement('span')
          note.textContent =
            'I colori sono del progetto e del tema: se cambi tema, il blocco lo segue.'
          note.style.cssText =
            'display:block;font-weight:400;font-size:12px;color:#474747;line-height:16.8px'
          title.closest('.list')?.after(note)
        }
      }
    },
    {
      Madisoft: 'neutro',
      'SDK e-receipts': 'blu',
    } as Record<string, string>,
  )
}

function writeSiteDrawing(mockup: Page) {
  return mockup.evaluate((drawing) => {
    for (const block of document.querySelectorAll<HTMLElement>(
      '[style*="preserve-3d"]',
    )) {
      block.style.height = drawing.heightPx
      if (block.parentElement) {
        block.parentElement.style.perspective = drawing.perspectivePx
      }
      const cap = block.querySelector<HTMLElement>('[style*="rotateX(90deg)"]')
      if (cap) {
        cap.style.top = drawing.capTopPx
        cap.style.transform = `rotateX(90deg) translateZ(${drawing.capLiftPx})`
      }
    }
  }, SITE_DRAWING)
}

/**
 * The panel's chapters are named as the page names them: the boards shorten
 * "Discipline" there, and only there, to fit six across.
 */
async function writeChapterName(mockup: Page) {
  await writeRowMarkFont(mockup)
  await writeSiteDrawing(mockup)
  await writeColorWords(mockup)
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
    const selects = await readSelectBoxes(ownerPage)
    let drawnSelects: typeof selects = []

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
        drawnSelects = await readSelectBoxes(mockup)
      },
      masks: toSliderMasks(live?.boxes),
    })
    // Only the face's and the measures' panels hold selects.
    if (selects.length > 0) {
      expectSameSelects(selects, drawnSelects)
    }
    if (live !== undefined) {
      expectSliders(live, drawn, toDisciplineShares())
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
    await waitForStillness(ownerPage)
    const live =
      board === 'TScenaMovimento' ? await readLiveSliders(ownerPage) : undefined
    let drawn: Awaited<ReturnType<typeof readDrawnSliders>> = []
    const selects = await readSelectBoxes(ownerPage)
    let drawnSelects: typeof selects = []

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
        drawnSelects = await readSelectBoxes(mockup)
      },
      toSliderMasks(live?.boxes),
    )
    // Only the face's and the measures' panels hold selects.
    if (selects.length > 0) {
      expectSameSelects(selects, drawnSelects)
    }
    if (live !== undefined) {
      expectSliders(live, drawn, toDisciplineShares())
    }
  })
}

test('a year in error keeps what is typed and holds publishing', async ({
  ownerPage,
}) => {
  const saves = countSaves(ownerPage)
  await ownerPage.goto('/cms/scena')
  await openRow(ownerPage, 'Backend')
  const year = ownerPage.getByLabel('Anno', { exact: true })
  const publish = ownerPage.getByRole('button', { name: /^Pubblica/ })
  const before = await year.inputValue()
  const write = async (value: string) => {
    const answered = saves()
    await year.fill(value)
    await year.press('Tab')
    // The answer to this edit's own save, not a «Salvato» already on screen.
    await expect.poll(saves).toBeGreaterThan(answered)
  }
  // Any year but the one there, so there is a save to wait for.
  const typed = before === '2031' ? '2030' : '2031'
  await write(typed)
  await expect(publish.first()).toBeEnabled()

  await year.click()
  await year.press('End')
  await year.pressSequentially('x')
  await year.press('Tab')

  await expect(year).toHaveValue(`${typed}x`)
  await expect(
    // Written on the field and announced: the same words twice.
    ownerPage.getByText('Correggi l’anno: un numero da 1990 a 2099.').first(),
  ).toBeVisible()
  // Astryx's own words for the same error are Italian too.
  await expect(ownerPage.getByText(/invalid/i)).toHaveCount(0)
  for (const button of await publish.all()) {
    await expect(button).toBeDisabled()
  }
  await ownerPage.reload()
  await openRow(ownerPage, 'Backend')
  await expect(year).toHaveValue(typed)
  await expect(publish.first()).toBeEnabled()
  // The draft goes back as it was: other tests publish it.
  await write(before)
})
