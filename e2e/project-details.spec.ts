import { expect, type Locator, type Page, test } from '@playwright/test'

import { findBlock, findChapterIndex } from './immersive-stage.fixture'
import { PROJECTS } from './project-mockup.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'
import { openMovingMockupFrame } from './visual/mockup-motion'
import { openMockupFrame } from './visual/mockup-page'
import { hover, readCentre, readStyles, RING } from './visual/page-checks'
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

const findNext = (page: Page) =>
  page.getByRole('link', { name: 'Apri il progetto →' })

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

/** Resolutions 1 and 6, as a visitor finds them. */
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
  await expect(page.getByText('02 / 09')).toBeVisible()
  await scrollToProgress(page, LAST)
  await expect(
    page.getByRole('link', { name: 'Precedente Madisoft' }),
  ).toBeVisible()
})

test('a row and its layer point at each other, by mouse and by keyboard', async ({
  page,
}) => {
  await openProject(page, 'expo')
  await scrollToProgress(page, 2.5 / 6)
  const row = page.locator('#architettura').getByRole('listitem').nth(1)
  const layer = findBlock(page).getByTestId('block-layer').nth(1)
  const readDepth = () =>
    layer.evaluate(
      (node: HTMLElement) =>
        new DOMMatrix(getComputedStyle(node).transform).m43,
    )
  await expect.poll(readDepth).toBe(0)
  await row.focus()
  await expect.poll(readDepth).toBeGreaterThan(0)
  await row.blur()
  await expect.poll(readDepth).toBe(0)
  await layer.dispatchEvent('mouseover')
  await expect(row).toHaveAttribute('data-active', 'true')

  // Another chapter puts both at rest, as in the mockup.
  await row.focus()
  await scrollToProgress(page, 3.5 / 6)
  await scrollToProgress(page, 2.5 / 6)
  await expect(row).toHaveAttribute('data-active', 'false')
  await expect(row).toBeFocused()
  await expect.poll(readDepth).toBe(0)

  // A row focused on the way to the chapter stays pointed at on arrival.
  await row.blur()
  await scrollToProgress(page, 1.5 / 6)
  await row.focus()
  await scrollToProgress(page, 2.5 / 6)
  await expect.poll(readDepth).toBeGreaterThan(0)
  await expect(row).toHaveAttribute('data-active', 'true')
})

test('with reduced motion the layers stand apart, and nothing moves', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize(VIEWPORT)
  await page.goto('/lavori/expo')
  // The phone's stack is in the page too, not shown.
  const layers = page
    .locator('#architettura')
    .getByTestId('block-layer')
    .filter({ visible: true })
  await expect(layers).toHaveCount(4)
  await expect(layers.first()).toBeVisible()
  const read = () =>
    layers.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).transform),
    )
  const before = await read()
  expect(new Set(before).size).toBe(4)
  await page.mouse.wheel(0, 1500)
  await page.mouse.move(200, 200)
  await waitForStillness(page)
  expect(await read()).toEqual(before)
})

for (const { slug } of PROJECTS) {
  for (const viewport of [
    VIEWPORT,
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
  ]) {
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

for (const viewport of [VIEWPORT, { width: 390, height: 844 }]) {
  test(`the still layers are whole, not cut, at ${String(viewport.width)}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize(viewport)
    for (const { slug } of PROJECTS) {
      await page.goto(`/lavori/${slug}`)
      const layers = page
        .locator('#architettura')
        .getByTestId('block-layer')
        .filter({ visible: true })
      await expect(layers.first()).toBeVisible()
      // How far the faces reach past the box that clips them.
      const cut = await layers.evaluateAll((nodes) => {
        const clip = nodes[0]?.parentElement?.parentElement
        const edges = clip?.getBoundingClientRect()
        const faces = nodes.flatMap((node) =>
          [...node.querySelectorAll('*')].map((face) =>
            face.getBoundingClientRect(),
          ),
        )
        return Math.max(
          (edges?.top ?? 0) - Math.min(...faces.map((face) => face.top)),
          Math.max(...faces.map((face) => face.bottom)) - (edges?.bottom ?? 0),
        )
      })
      expect.soft(cut, slug).toBeLessThanOrEqual(0)
    }
  })
}
