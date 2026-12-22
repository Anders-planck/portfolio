import { expect, type Locator, type Page, test } from '@playwright/test'

import { findBlock, findChapterIndex } from './immersive-stage.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'
import { openMovingMockupFrame } from './visual/mockup-motion'
import { openMockupFrame } from './visual/mockup-page'
import { readStyles } from './visual/page-checks'
import { expectStackedChapters, expectStageFits } from './visual/stage-fit'

/**
 * Hover, focus and fit on Percorso: the ring, the pull of the way to the
 * work and the focus outline are the mockup's; nothing overlaps at either
 * screen; under 1024px the chapters stack.
 */
const VIEWPORT = { width: 1440, height: 900 }

const toProgress = (chapterIndex: number) => (chapterIndex + 0.5) / 6

async function openPercorso(page: Page, viewport = VIEWPORT) {
  await page.setViewportSize(viewport)
  await page.goto('/percorso')
  await expect(findBlock(page)).toBeVisible()
}

async function readCentre(element: Locator) {
  const box = await element.boundingBox()
  if (box === null) {
    throw new Error('the element is not on screen')
  }
  return { left: box.x + box.width / 2, top: box.y + box.height / 2 }
}

async function hover(page: Page, element: Locator) {
  const centre = await readCentre(element)
  await page.mouse.move(centre.left, centre.top)
  await waitForStillness(page)
}

const RING = ['width', 'height', 'background-color', 'border-top-color']

test('the ring grows over each target as in the mockup', async ({
  page,
  context,
}) => {
  await openPercorso(page)
  await scrollToProgress(page, toProgress(5))
  const mockup = await context.newPage()
  await mockup.setViewportSize(VIEWPORT)
  const ring = page.locator('[data-cursor-ring]')
  for (const [state, target, label] of [
    ['link', findChapterIndex(page).getByRole('button').first(), ''],
    ['link', page.getByRole('button', { name: 'Capitolo precedente' }), ''],
    ['cube', findBlock(page), 'Trascina'],
    ['next', page.getByRole('link', { name: 'Guarda i lavori →' }), 'Apri'],
  ] as const) {
    await openMockupFrame(mockup, 'Percorso', toProgress(5), {
      state: { hk: state, inside: true },
    })
    // The ring is the one element with a 1.5px edge.
    const expected = await readStyles(
      mockup.locator('[style*="1.5px solid"]'),
      RING,
    )
    await hover(page, target)
    await expect
      .poll(() => readStyles(ring, RING), { message: state })
      .toEqual(expected)
    await expect(ring).toHaveText(label)
  }
})

test('hovering the dial and the index changes nothing but the ring', async ({
  page,
}) => {
  await openPercorso(page)
  const PAINT = ['background-color', 'color', 'transform']
  for (const target of [
    page.getByRole('button', { name: 'Capitolo successivo' }),
    findChapterIndex(page).getByRole('button').nth(2),
  ]) {
    await page.mouse.move(0, 899)
    await waitForStillness(page)
    const rest = await readStyles(target, PAINT)
    await hover(page, target)
    expect(await readStyles(target, PAINT)).toEqual(rest)
  }
})

test('the way to the work leans to the pointer as in the mockup', async ({
  page,
}) => {
  await openPercorso(page)
  await scrollToProgress(page, toProgress(5))
  const link = page.getByRole('link', { name: 'Guarda i lavori →' })
  await expect(link).toBeInViewport()
  await waitForStillness(page)
  const centre = await readCentre(link)
  await page.mouse.move(centre.left + 100, centre.top + 20)
  const readShift = (element: Locator) =>
    element.evaluate((node) => {
      const matrix = new DOMMatrix(getComputedStyle(node).transform)
      return [matrix.m41, matrix.m42].map(Math.round)
    })
  // `magT` and `magInnerT`: 35% and 12% of the distance from the centre.
  await expect.poll(() => readShift(link)).toEqual([35, 7])
  await expect
    .poll(() => readShift(link.locator('[data-magnet-label]')))
    .toEqual([12, 2])
})

const OUTLINE = [
  'outline-style',
  'outline-width',
  'outline-color',
  'outline-offset',
]

test('the keyboard focus on the dial and the index is the mockup’s', async ({
  page,
  context,
}) => {
  await openPercorso(page)
  const mockup = await context.newPage()
  await openMovingMockupFrame(mockup, 'Percorso', toProgress(0))
  for (const [live, drawn] of [
    [
      page.getByRole('button', { name: 'Capitolo successivo' }),
      mockup.getByRole('button', { name: 'Capitolo successivo' }),
    ],
    [
      findChapterIndex(page).getByRole('button').first(),
      mockup.locator('.chap').first(),
    ],
  ] as const) {
    await drawn.focus()
    await live.focus()
    await expect
      .poll(() => readStyles(live, OUTLINE))
      .toEqual(await readStyles(drawn, OUTLINE))
  }
})

for (const viewport of [VIEWPORT, { width: 1280, height: 720 }]) {
  const size = `${String(viewport.width)}×${String(viewport.height)}`

  test(`nothing overlaps, nor the footer shows, at ${size}`, async ({
    page,
  }) => {
    await openPercorso(page, viewport)
    await expectStageFits(page)
  })
}

for (const width of [1023, 390]) {
  test(`at ${String(width)}px the chapters stack, with no Block`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/percorso')
    await expectStackedChapters(page)
  })
}
