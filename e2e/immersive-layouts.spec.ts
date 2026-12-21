import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import {
  DEMO_PATH,
  findBlock,
  findChapterIndex,
  NARROW,
  openImmersiveDemo,
  WIDE,
} from './immersive-stage.fixture'
import { waitForEntrances } from './stillness.fixture'

const CHAPTER_IDS = [
  'apertura',
  'scorrimento',
  'puntatore',
  'ancore',
  'impaginazione',
]

interface Box {
  name: string
  top: number
  bottom: number
  left: number
  right: number
}

/**
 * The boxes on screen while `chapterId` is pinned: its text, the Block, the
 * chapter navigation, the hint under it (only at the first and last chapter)
 * and the chapter index.
 */
function readSceneBoxes(page: Page, chapterId: string): Promise<Box[]> {
  return page.evaluate((id) => {
    const toBox = (name: string, element: Element | null | undefined) => {
      const rect = element?.getBoundingClientRect()
      return {
        name,
        top: rect?.top ?? Number.NaN,
        bottom: rect?.bottom ?? Number.NaN,
        left: rect?.left ?? Number.NaN,
        right: rect?.right ?? Number.NaN,
      }
    }
    const navigation = document.querySelector(
      '[role="group"][aria-label="Capitolo"]',
    )
    // What a reader sees of the text, not the column it is set in (the
    // mockup's column is wider than its lines): the lines and the buttons.
    const textRects = (root: Element | null | undefined) => {
      const rects: DOMRect[] = []
      const walker = document.createTreeWalker(
        root ?? document.body,
        NodeFilter.SHOW_TEXT,
      )
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if ((node.textContent ?? '').trim() !== '') {
          const range = document.createRange()
          range.selectNodeContents(node)
          rects.push(range.getBoundingClientRect())
        }
      }
      root
        ?.querySelectorAll('a, button')
        .forEach((control) => rects.push(control.getBoundingClientRect()))
      return rects
    }
    const toTextBox = (name: string, root: Element | null | undefined) => {
      const rects = textRects(root)
      return {
        name,
        top: Math.min(...rects.map((rect) => rect.top)),
        bottom: Math.max(...rects.map((rect) => rect.bottom)),
        left: Math.min(...rects.map((rect) => rect.left)),
        right: Math.max(...rects.map((rect) => rect.right)),
      }
    }
    return [
      toTextBox(
        'chapter text',
        document.getElementById(id)?.firstElementChild?.firstElementChild,
      ),
      // The Block itself, not the padding round it that catches the drag.
      toBox(
        'block',
        document.querySelector('[role="group"][aria-label="Blocco"]')
          ?.firstElementChild,
      ),
      toBox('chapter navigation', navigation),
      toBox(
        'chapter index',
        document.querySelector('nav[aria-label="Capitoli"]'),
      ),
      ...(navigation?.nextElementSibling
        ? [toBox('hint', navigation.nextElementSibling)]
        : []),
    ]
  }, chapterId)
}

function overlaps(first: Box, second: Box): boolean {
  return (
    first.left < second.right &&
    second.left < first.right &&
    first.top < second.bottom &&
    second.top < first.bottom
  )
}

test('at 1280×720 nothing overlaps and the scene stays on screen', async ({
  page,
}) => {
  await openImmersiveDemo(page)
  const headerBottom =
    (await page.getByRole('banner').boundingBox())?.height ?? 0
  for (const chapterId of CHAPTER_IDS) {
    await page.evaluate((id) => {
      document.getElementById(id)?.scrollIntoView({ block: 'start' })
    }, chapterId)
    // The stage glides to the chapter's place: wait for it to arrive.
    await expect
      .poll(
        async () => {
          const boxes = await readSceneBoxes(page, chapterId)
          const outside = boxes
            .filter((box) => box.top < headerBottom || box.bottom > WIDE.height)
            .map((box) => `${box.name} is off the scene`)
          const overlapping = boxes.flatMap((box, index) =>
            boxes
              .slice(index + 1)
              .filter((other) => overlaps(box, other))
              .map((other) => `${box.name} × ${other.name}`),
          )
          return [...outside, ...overlapping]
        },
        { message: chapterId },
      )
      .toEqual([])
  }
})

test('the immersive layout has no axe violations', async ({ page }) => {
  await openImmersiveDemo(page)
  await waitForEntrances(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('a narrow screen gets the linear layout, with no axe violations', async ({
  page,
}) => {
  await page.setViewportSize(NARROW)
  await page.goto(DEMO_PATH)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Demo del motore immersivo' }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(4)
  await expect(findBlock(page)).toHaveCount(0)
  await expect(findChapterIndex(page)).toHaveCount(0)
  await waitForEntrances(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('a wide screen gets the linear layout and a still Block', async ({
    page,
  }) => {
    await page.setViewportSize(WIDE)
    await page.goto(`${DEMO_PATH}#impaginazione`)
    await expect(
      page.getByRole('heading', { name: 'Lineare quando serve' }),
    ).toBeInViewport()
    await expect(findBlock(page)).toHaveCount(0)
    await expect(findChapterIndex(page)).toHaveCount(0)
    for (const chapterId of CHAPTER_IDS) {
      await expect(page.locator(`section#${chapterId}`)).toHaveCount(1)
    }
    await waitForEntrances(page)
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })
})
