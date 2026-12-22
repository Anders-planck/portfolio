import { expect, type Locator, type Page, test } from '@playwright/test'

import { findBlock, findChapterIndex } from './immersive-stage.fixture'
import { PROJECTS } from './project-mockup.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'
import { openMovingMockupFrame } from './visual/mockup-motion'
import { openMockupFrame } from './visual/mockup-page'
import { readStyles } from './visual/page-checks'
import { expectStackedChapters, expectStageFits } from './visual/stage-fit'

/**
 * Hover, focus and fit on a project page: the ring, the pull of the way to the
 * next project and the focus outline are the mockup's; the breadcrumb and
 * what resolution 6 adds are there; nothing overlaps; under 1024px the
 * chapters stack.
 */
const VIEWPORT = { width: 1440, height: 900 }
const LAST = 5.5 / 6
const PROPS = { props: { slug: 'expo' } }

async function openProject(page: Page, slug: string, viewport = VIEWPORT) {
  await page.setViewportSize(viewport)
  await page.goto(`/lavori/${slug}`)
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

const findNext = (page: Page) => page.getByRole('link', { name: /^Apri .* →$/ })

const RING = ['width', 'height', 'background-color', 'border-top-color']

test('the ring grows over each target as in the mockup', async ({
  page,
  context,
}) => {
  await openProject(page, 'expo')
  await scrollToProgress(page, LAST)
  const mockup = await context.newPage()
  await mockup.setViewportSize(VIEWPORT)
  const ring = page.locator('[data-cursor-ring]')
  for (const [state, target, label] of [
    ['link', findChapterIndex(page).getByRole('button').first(), ''],
    ['link', page.getByRole('link', { name: 'Tutti i lavori' }), ''],
    ['cube', findBlock(page), 'Trascina'],
    ['next', findNext(page), 'Apri'],
  ] as const) {
    await openMockupFrame(mockup, 'ProgettoView', LAST, {
      ...PROPS,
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

test('the way to the next project leans to the pointer as in the mockup', async ({
  page,
}) => {
  await openProject(page, 'expo')
  await scrollToProgress(page, LAST)
  const link = findNext(page)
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
  await openProject(page, 'expo')
  const mockup = await context.newPage()
  await openMovingMockupFrame(mockup, 'ProgettoView', 0.5 / 6, PROPS)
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

// What the fidelity comparison masks, asserted here (resolutions 1 and 6).
test('the breadcrumb, the place and the previous project are there', async ({
  page,
}) => {
  await openProject(page, 'sdk')
  const breadcrumb = page.getByRole('navigation', {
    name: 'Percorso di navigazione',
  })
  await expect(breadcrumb).toContainText('SDK e-receipts')
  await expect(breadcrumb.getByRole('link', { name: 'Lavori' })).toBeVisible()
  // It stays above the column, which starts at 8rem.
  const box = await breadcrumb.boundingBox()
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(128)
  await expect(page.getByText('2 / 9')).toBeVisible()
  await scrollToProgress(page, LAST)
  await expect(
    page.getByRole('link', { name: 'Lavoro precedente: Madisoft' }),
  ).toBeVisible()
})

for (const { slug } of PROJECTS) {
  for (const viewport of [VIEWPORT, { width: 1280, height: 720 }]) {
    const size = `${String(viewport.width)}×${String(viewport.height)}`

    test(`${slug}: nothing overlaps, nor the footer shows, at ${size}`, async ({
      page,
    }) => {
      await openProject(page, slug, viewport)
      await expectStageFits(page)
    })
  }

  test(`${slug}: under 1024px the chapters stack, with no Block`, async ({
    page,
  }) => {
    for (const width of [1023, 390]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(`/lavori/${slug}`)
      await expectStackedChapters(page)
    }
  })
}
