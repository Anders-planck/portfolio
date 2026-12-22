import { expect, type Page } from '@playwright/test'

/** A string of the mockup and what a resolution makes the page say instead. */
export type CopyDifference = readonly [mockup: string, page: string]

/**
 * Writes into the mockup the listed differences and nothing else, so any
 * other difference of copy shows in the pixels and the text comparisons.
 * Each string must be in the mockup exactly once.
 */
export async function applyCopyDifferences(
  mockup: Page,
  differences: readonly CopyDifference[],
) {
  const found = await mockup.evaluate((pairs) => {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    )
    const nodes: Node[] = []
    while (walker.nextNode() !== null) {
      nodes.push(walker.currentNode)
    }
    return pairs.map(([from, to]) => {
      const matches = nodes.filter((node) => node.textContent === from)
      matches.forEach((node) => {
        node.textContent = to
      })
      return matches.length
    })
  }, differences)
  expect(
    differences.filter((_, index) => found[index] !== 1),
    'differences not found once in the mockup',
  ).toEqual([])
}

/**
 * PLAN resolution 11: one line-height, the theme's, on the root the mockup
 * sets another on (1.55, or 1.65 on Nota).
 */
export async function applyThemeLineHeight(mockup: Page) {
  await mockup
    .locator('[style*="line-height: 1.55"], .has-cursor')
    .evaluate((root) => {
      root.style.lineHeight = '1.5'
    })
}

/** Resolutions 3 and 12: the chapter control counts from 00, the opening. */
export const toDialDifference = (
  index: number,
  name: string,
): CopyDifference => [
  `0${String(index + 1)} / 06 · ${name}`,
  `0${String(index)} / 05 · ${name}`,
]
