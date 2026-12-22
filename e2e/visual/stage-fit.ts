import { expect, type Page } from '@playwright/test'

import {
  findBlock,
  findChapterIndex,
  findFrontFace,
} from '../immersive-stage.fixture'
import { waitForStillness } from '../stillness.fixture'
import { scrollToProgress } from './home-frame'
import {
  expectNoOverlap,
  overlaps,
  readContentEdges,
  readEdges,
} from './page-checks'

/**
 * A page's Stage fits its screen, chapter by chapter: the column, the control,
 * the hint, the index and the bar never overlap, the Block's faces cover none
 * of them, and the footer stays below the first screen.
 */
export async function expectStageFits(page: Page) {
  const height = page.viewportSize()?.height ?? 0
  const footer = await page.getByRole('contentinfo').boundingBox()
  expect(footer?.y).toBeGreaterThanOrEqual(height)
  for (let chapterIndex = 0; chapterIndex < 6; chapterIndex += 1) {
    await scrollToProgress(page, (chapterIndex + 0.5) / 6)
    await waitForStillness(page)
    // The chapter asked for is the one measured.
    await expect(
      page.locator('section[id][aria-labelledby]').nth(chapterIndex),
    ).toHaveAttribute('data-active', 'true')
    // The column's content, not its box: text can spill out of a fixed height.
    const column = await readContentEdges(
      page
        .locator(
          'section[data-active="true"] h1, section[data-active="true"] h2',
        )
        .locator('xpath=../..'),
    )
    // A project page's breadcrumb, stuck over the top of the column.
    const breadcrumb = page.getByRole('navigation', {
      name: 'Percorso di navigazione',
    })
    if ((await breadcrumb.count()) > 0) {
      const trail = await readContentEdges(breadcrumb)
      expect(
        overlaps(column, trail),
        `chapter ${String(chapterIndex)}: text from ${String(column.top)}, breadcrumb to ${String(trail.bottom)}`,
      ).toBe(false)
    }
    // And the column ends above the bottom bar.
    const bar = await readEdges(page.locator('[data-stage-bar]'))
    expect(
      column.bottom,
      `chapter ${String(chapterIndex)}: text above the bar`,
    ).toBeLessThanOrEqual(bar.top)
    const around = [
      page.getByRole('group', { name: 'Capitolo' }),
      page.getByText(/scorri per cambiare capitolo|Passa su uno strato/),
      findChapterIndex(page),
      page.locator('[data-stage-bar]'),
    ]
    await expectNoOverlap(page, around)
    const boxes = await Promise.all(around.map((element) => readEdges(element)))
    for (const [index, box] of boxes.entries()) {
      expect(
        overlaps(column, box),
        `chapter ${String(chapterIndex)}: text and box ${String(index)}`,
      ).toBe(false)
    }
    // The Block's faces, as far as they reach once turned.
    // And the layers of an opened Block, where they are the ones on screen.
    const faces = await findBlock(page)
      .locator('[role="button"], button, [data-testid="block-layer"] *')
      .evaluateAll((elements) =>
        elements
          .filter((element) =>
            element.checkVisibility({ opacityProperty: true }),
          )
          .map(
            (element) => element.getBoundingClientRect().toJSON() as DOMRect,
          ),
      )
    for (const box of [column, ...boxes]) {
      const isCovered = faces.some((face) => overlaps(face, box))
      expect(isCovered, `chapter ${String(chapterIndex)}`).toBe(false)
    }
  }
  await expect(findFrontFace(page)).toHaveCount(1)
}

/** Under 1024px: no Block, no index, the chapters one under another. */
export async function expectStackedChapters(page: Page) {
  await expect(findBlock(page)).toHaveCount(0)
  await expect(findChapterIndex(page)).toBeHidden()
  const sections = page.locator('section[id][aria-labelledby]')
  await expect(sections).toHaveCount(6)
  await expectNoOverlap(page, await sections.all())
  const tops = await sections.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().top),
  )
  expect(tops).toEqual([...tops].sort((first, second) => first - second))
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0)
}
