import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

// eslint-disable-next-line boundaries/dependencies -- the server's limits are what the sliders are checked against
import { APPEARANCE_LIMITS } from '../convex/model/appearance'
import { test } from './cms-test'
import {
  CURSOR_MARGIN_PX,
  readRing,
  showWord,
  SLAB_RING,
} from './cursor-pill.fixture'
import {
  BOARD_APPEARANCE_DRAFT,
  expectSheetScreenToOverlay,
  expectSliders,
  keepDraft,
  readDrawnSliders,
  readLiveSliders,
  type RoundedApart,
  stubSiteBoard,
  toSliderMasks,
  toSliderShare,
  writeRowMarkFont,
  writeSliderShares,
  writeTouchFields,
} from './sito-boards'
import { waitForStillness } from './stillness.fixture'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'

const { motion } = BOARD_APPEARANCE_DRAFT.fields
const limits = APPEARANCE_LIMITS

/** The shares of each panel's sliders, in the order it lists them. */
const PANEL_SHARES = {
  Ingressi: [
    toSliderShare(motion.entryDistancePx, limits.entryDistancePx),
    toSliderShare(motion.staggerDelayMs, limits.staggerDelayMs),
    toSliderShare(motion.lineDelayMs, limits.lineDelayMs),
  ],
  Cursore: [toSliderShare(motion.cursor.ringInertia, limits.ringInertia)],
  Magnetico: [
    toSliderShare(motion.magnetic.radiusPx, limits.magneticRadiusPx),
    toSliderShare(motion.magnetic.strength, limits.magneticStrength),
    toSliderShare(motion.magnetic.textStrength, limits.magneticTextStrength),
    toSliderShare(motion.cardTilt.pitchDeg, limits.cardTiltPitchDeg),
    toSliderShare(motion.cardTilt.yawDeg, limits.cardTiltYawDeg),
  ],
  Accessibilità: [],
}

/**
 * Our sheet's body scrolls by the 12px its 44px fields add; the board's sheet
 * grows instead. Chromium then paints our drawings in a scrolled layer, and
 * the 92px circle's edge antialiases apart: the board's body scrolls too.
 */
const PHONE_CAPPED_SHEET_CSS = `
  aside.dr { height: calc(100vh - 56px) !important }
  aside.dr .db { min-height: 0; overflow: auto }
  aside.dr .db > * { flex-shrink: 0 }
  aside.dr .df { position: static }`

/**
 * The one slider allowed 1px between the paints, by its place among the frame's:
 * Magnetico's `Inclinazione · Y`, the 6th, in a column starting at x 1216.5.
 */
const ROUNDED_APART: Partial<Record<string, Record<number, RoundedApart>>> = {
  'Animazioni-magnetico': {
    5: { laidOut: 1322.37, page: 1323, board: 1322 },
  },
}

const TEMPO_SHARE = toSliderShare(motion.tempo, limits.tempo)

/** The boards round each bar to the eye: the durations give the true widths. */
async function writeBarWidths(mockup: Page) {
  await mockup.locator('.prog i').evaluateAll((bars: HTMLElement[]) => {
    const texts = bars.map((bar) => bar.closest('.row')?.lastElementChild)
    const durations = texts.map((text) =>
      Number.parseInt(text?.textContent ?? '', 10),
    )
    const longest = Math.max(...durations)
    for (const [index, bar] of bars.entries()) {
      bar.style.width = `${String(((durations[index] ?? 0) / longest) * 100)}%`
    }
  })
}

async function openBoard(page: Page, board: string) {
  await stubSiteBoard(page, {}, { appearance: BOARD_APPEARANCE_DRAFT })
  await openForBoard(page, board, '/cms/animazioni')
  await expect(page.getByText('Salvato · 14:32')).toBeVisible()
  await expect(page.getByText('4 modifiche in bozza.')).toBeVisible()
  // The easing curve has no row on the boards; the screen keeps showing it.
  await page.addStyleTag({
    content: `ul[aria-label="Durate con questo tempo"] li:last-child { display: none }
      ul[aria-label="Durate con questo tempo"] li:nth-last-child(2) { border-bottom-width: 0 !important }`,
  })
}

async function openRow(page: Page, name: string) {
  await page.getByRole('button', { name: new RegExp(`^.?${name}`) }).click()
  // The boards draw no row under the pointer.
  await page.mouse.move(0, 0)
}

/** The board only draws the cursor: the words under it say what it is. */
function writeCursorHint(mockup: Page) {
  return mockup.evaluate(() => {
    for (const drawing of document.querySelectorAll<HTMLElement>(
      '.db > div[style*="height:170px"]',
    )) {
      const line = document.createElement('span')
      line.textContent = 'Punto di 6px + anello che lo insegue'
      line.style.cssText =
        'display:block;font-size:12px;color:#474747;line-height:16.8px'
      const group = document.createElement('div')
      group.style.cssText = 'display:flex;flex-direction:column;gap:6px'
      drawing.replaceWith(group)
      drawing.style.flexShrink = '0'
      group.append(drawing, line)
    }
  })
}

for (const [board, label, state, row] of [
  ['Animazioni', 'Animazioni-ingressi', 0, 'Ingressi'],
  ['Animazioni', 'Animazioni', 1, 'Cursore'],
  ['Animazioni', 'Animazioni-magnetico', 2, 'Magnetico'],
  ['Animazioni', 'Animazioni-accessibilita', 3, 'Accessibilità'],
  ['Animazioni', 'Animazioni-chiuso', -1, undefined],
  ['TAnimazioni', 'TAnimazioni', -1, undefined],
  ['TAnimazioniD', 'TAnimazioniD', 1, 'Cursore'],
] as const) {
  test(label, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, board)
    if (row !== undefined) {
      await openRow(ownerPage, row)
    }
    // On a phone an open sheet veils the tempo slider behind it.
    const isSheet = board === 'TAnimazioniD'
    const shares = [
      ...(isSheet ? [] : [TEMPO_SHARE]),
      ...(row === undefined ? [] : PANEL_SHARES[row]),
    ]
    const live = await readLiveSliders(
      ownerPage,
      isSheet
        ? ownerPage.getByRole('dialog').locator('.astryx-slider-control')
        : undefined,
    )
    const ranges = isSheet ? 'aside input[type=range]' : 'input[type=range]'
    let drawn: Awaited<ReturnType<typeof readDrawnSliders>> = []

    const prepare = async (mockup: Page) => {
      await writeRowMarkFont(mockup)
      await writeCursorHint(mockup)
      await writeBarWidths(mockup)
      await writeSliderShares(mockup, shares, ranges)
      if (isSheet) {
        await mockup.addStyleTag({ content: PHONE_CAPPED_SHEET_CSS })
      }
      // Phone fields are 44px to the touch here (the theme's rule), 40 drawn.
      if (isSheet) {
        await writeTouchFields(mockup)
      }
      drawn = await readDrawnSliders(mockup, ranges)
    }
    const masks = toSliderMasks(live.boxes)
    if (isSheet) {
      // The sheet's board opens on the cursor by itself.
      await expectSheetScreenToOverlay(
        { page: ownerPage, browser },
        board,
        prepare,
        masks,
      )
    } else {
      await expectToOverlayCmsBoard({
        page: ownerPage,
        browser,
        board,
        label,
        // A literal key: `i` is the board's own name, too short for the lint.
        state: { ['i']: state },
        prepare,
        masks,
      })
    }
    expectSliders(live, drawn, shares, ROUNDED_APART[label])
  })
}

test('the keyboard reaches the sliders and the words, with a focus ring', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms/animazioni')
  const tempo = ownerPage.getByRole('slider', { name: 'Tempo' })
  await tempo.focus()
  await ownerPage.keyboard.press('Shift+Tab')
  await ownerPage.keyboard.press('Tab')
  await expect(tempo).toBeFocused()
  await expect(tempo).not.toHaveCSS('outline-style', 'none')

  const row = ownerPage.getByRole('button', { name: /^.?Cursore/ })
  await row.focus()
  await ownerPage.keyboard.press('Enter')
  const word = ownerPage.getByRole('textbox', { name: 'Scritta su Blocco 3D' })
  await word.focus()
  await ownerPage.keyboard.press('Shift+Tab')
  await ownerPage.keyboard.press('Tab')
  await expect(word).toBeFocused()
  await expect(word.locator('..')).not.toHaveCSS('outline-style', 'none')
  await ownerPage.keyboard.press('Escape')
  await expect(word).toHaveCount(0)
  await expect(row).toBeFocused()
})

/** What runs past its box: the page, the panel, a segment's word. */
function findCut(page: Page) {
  return page.evaluate(() => {
    const boxes = [
      document.documentElement,
      ...document.querySelectorAll(
        'main, main ul, main li, dialog, dialog div',
      ),
      ...document.querySelectorAll('.astryx-segmented-control-item span'),
    ]
    return boxes
      .filter(
        // A box that lets its content show cuts nothing (a slider's bleed).
        (box) =>
          getComputedStyle(box).overflowX !== 'visible' &&
          box.clientWidth > 0 &&
          box.scrollWidth > box.clientWidth + 1,
      )
      .map((box) => `${box.tagName}: ${box.textContent.slice(0, 40)}`)
  })
}

/**
 * How many pairs of the open panel's controls share some area. Accessibility
 * has none; every other panel has at least two, or nothing was measured.
 */
function countOverlaps(page: Page) {
  return page
    .getByRole('complementary')
    .or(page.getByRole('dialog'))
    .evaluate((panel) => {
      const boxes = [
        ...panel.querySelectorAll(
          '.astryx-slider, .astryx-segmented-control, .astryx-switch, input[type="text"]',
        ),
      ].map((control) => control.getBoundingClientRect())
      if (boxes.length < 2 && panel.querySelector('[role="slider"]')) {
        throw new Error('the panel’s controls were not found')
      }
      return boxes.flatMap((one, index) =>
        boxes
          .slice(index + 1)
          .filter(
            (other) =>
              one.left < other.right &&
              other.left < one.right &&
              one.top < other.bottom &&
              other.top < one.bottom,
          ),
      ).length
    })
}

for (const width of [320, 390, 768, 1024]) {
  test(`nothing is cut at ${String(width)}px, panels open`, async ({
    ownerPage,
  }) => {
    await ownerPage.setViewportSize({ width, height: 900 })
    await ownerPage.goto('/cms/animazioni')
    const rows = ownerPage.getByRole('list', { name: 'Dettagli nostri' })
    await rows.waitFor()
    expect(await findCut(ownerPage)).toEqual([])
    for (const name of [
      'Ingressi',
      'Cursore',
      'Magnetico',
      'Accessibilità',
    ] as const) {
      await rows.getByRole('button', { name: new RegExp(`^.?${name}`) }).click()
      expect(await findCut(ownerPage), name).toEqual([])
      expect(await countOverlaps(ownerPage), name).toBe(0)
      await ownerPage.keyboard.press('Escape')
      await expect(ownerPage.getByRole('dialog')).toHaveCount(0)
    }
  })
}

test('no axe violations with a panel open', async ({ ownerPage }) => {
  await ownerPage.goto('/cms/animazioni')
  await ownerPage.getByRole('button', { name: /^.?Cursore/ }).click()
  await ownerPage.getByText('Solo su computer con il mouse').waitFor()
  await waitForStillness(ownerPage)
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

/** The preview's label circle, the ring over a slab (board Animazioni). */
const LABEL_DIAMETER_PX = 92

// The preview draws the board's type, but its pill is as wide as the site's:
// the word in the site's type and the margins, max(92, word + 2 × 17.47).
for (const letter of ['M', 'i']) {
  test(`the longest word of ${letter} makes the site's pill in the preview`, async ({
    ownerPage,
  }) => {
    const word = letter.repeat(APPEARANCE_LIMITS.cursorLabelLength.max)
    const site = await ownerPage.context().newPage()
    await showWord(site, SLAB_RING, word)
    const onSite = await readRing(site)
    const expectedWidthPx = Math.max(
      LABEL_DIAMETER_PX,
      onSite.textWidth + 2 * CURSOR_MARGIN_PX,
    )
    expect(Math.abs(onSite.width - expectedWidthPx)).toBeLessThan(1)
    await site.close()

    await keepDraft(ownerPage)
    await ownerPage.goto('/cms/animazioni')
    await ownerPage.getByRole('button', { name: /^.?Cursore/ }).click()
    await ownerPage
      .getByRole('textbox', { name: 'Scritta su Lastre e schede progetto' })
      .fill(word)
    const drawing = ownerPage.getByRole('img', { name: /Punto/ })
    await expect(drawing.getByText(word).first()).toBeAttached()
    const inPreview = await drawing.evaluate((element, shownWord) => {
      const text = [...element.querySelectorAll('span, div')].find(
        (candidate) =>
          candidate.textContent === shownWord &&
          candidate.children.length === 0 &&
          candidate.checkVisibility({ visibilityProperty: true }),
      )
      const pill = text?.closest('.cursor-pill')?.getBoundingClientRect()
      const run = document.createRange()
      if (text !== undefined) run.selectNodeContents(text)
      const painted = run.getBoundingClientRect()
      return {
        lineCount: run.getClientRects().length,
        width: pill?.width ?? 0,
        height: pill?.height ?? 0,
        left: painted.left - (pill?.left ?? 0),
        right: (pill?.right ?? 0) - painted.right,
      }
    }, word)
    expect(inPreview.lineCount).toBe(1)
    expect(inPreview.height).toBeCloseTo(LABEL_DIAMETER_PX, 0)
    expect(Math.abs(inPreview.width - expectedWidthPx)).toBeLessThan(1)
    expect(Math.min(inPreview.left, inPreview.right)).toBeGreaterThan(0)
  })
}

test.describe('on touch', () => {
  test.use({ hasTouch: true })

  test('the entry switches’ touch areas do not run into each other', async ({
    ownerPage,
  }) => {
    await ownerPage.setViewportSize({ width: 390, height: 900 })
    await ownerPage.goto('/cms/animazioni')
    await ownerPage.getByRole('button', { name: /^.?Ingressi/ }).click()
    const switches = ownerPage.getByRole('dialog').getByRole('switch')
    await expect(switches.first()).toBeVisible()
    await waitForStillness(ownerPage)

    const areas = await switches.evaluateAll((inputs) =>
      inputs.map((input) => {
        const { top, bottom, height } = input.getBoundingClientRect()
        const drawn = input.parentElement?.getBoundingClientRect()
        const middle = (top + bottom) / 2
        const drawnMiddle = ((drawn?.top ?? 0) + (drawn?.bottom ?? 0)) / 2
        return { top, bottom, height, off: Math.abs(middle - drawnMiddle) }
      }),
    )

    expect(areas.length).toBeGreaterThan(1)
    for (const [index, area] of areas.entries()) {
      expect(area.height).toBe(36)
      expect(area.off).toBeLessThanOrEqual(1)
      expect(area.bottom).toBeLessThanOrEqual(
        areas[index + 1]?.top ?? Number.POSITIVE_INFINITY,
      )
    }
  })
})
