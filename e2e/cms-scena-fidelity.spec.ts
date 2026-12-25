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
  writeSliderShares,
} from './sito-boards'
import { waitForStillness } from './stillness.fixture'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'

/** Scena 3D against Scena, ScenaMovimento, ScenaLimite and their phone boards. */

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
  await writeSiteDrawing(mockup)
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

/** ScenaLimite's state: the second face's label 27 characters long. */
async function writeLongLabel(page: Page) {
  const field = page.getByRole('textbox', { name: 'Etichetta (disciplina)' })
  await field.fill('Backend distribuito e cloud')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(
    page.getByText('Non salvato: correggi il campo segnato'),
  ).toBeVisible()
  // The board draws no focus on the field.
  await field.blur()
}

const isLimitBoard = (board: string) => board.endsWith('ScenaLimite')

for (const [label, row, state] of [
  ['Scena', 'Backend', 1],
  ['ScenaMovimento', 'Movimento per capitolo', 4],
  ['ScenaLimite', 'Backend', 1],
] as const) {
  test(`${label}, with its panel open`, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, label)
    await openRow(ownerPage, row)
    if (isLimitBoard(label)) {
      await writeLongLabel(ownerPage)
    }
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
  ['TScenaLimite', 'Backend'],
] as const) {
  test(board, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, board)
    await openRow(ownerPage, row)
    if (isLimitBoard(board)) {
      await writeLongLabel(ownerPage)
    }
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

test('a year in error keeps what is typed, unsaved, and publishing goes on', async ({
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
  // A field error holds back the field, not publishing what is saved
  // (ScenaLimite, ProgettoCampo, NotaBloccata).
  await expect(
    ownerPage.getByText('Non salvato: correggi il campo segnato'),
  ).toBeVisible()
  for (const button of await publish.all()) {
    await expect(button).toBeEnabled()
  }
  await ownerPage.reload()
  await openRow(ownerPage, 'Backend')
  await expect(year).toHaveValue(typed)
  await expect(publish.first()).toBeEnabled()
  // The draft goes back as it was: other tests publish it.
  await write(before)
})

test('a label held back survives a trip to another language', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms/scena')
  await openRow(ownerPage, 'Backend')
  await writeLongLabel(ownerPage)

  await ownerPage.getByRole('radio', { name: 'EN' }).click()
  await expect(ownerPage.getByRole('radio', { name: 'EN' })).toBeChecked()
  await ownerPage.getByRole('radio', { name: 'IT' }).click()
  await openRow(ownerPage, 'Backend distribuito e cloud')

  const field = ownerPage.getByRole('textbox', {
    name: 'Etichetta (disciplina)',
  })
  await expect(field).toHaveValue('Backend distribuito e cloud')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(
    ownerPage.getByText('27 di 24 caratteri: accorcia di 3.'),
  ).toBeVisible()
})
