import { expect, type Locator, type Page } from '@playwright/test'

/** The computed values of one element, read the same way on both pages. */
export function readStyles(element: Locator, properties: string[]) {
  return element.evaluate(
    (node, names) =>
      Object.fromEntries(
        names.map((name) => [
          name,
          getComputedStyle(node).getPropertyValue(name),
        ]),
      ),
    properties,
  )
}

interface Edges {
  left: number
  top: number
  right: number
  bottom: number
}

/** Whether two boxes share a pixel. */
export function overlaps(first: Edges, second: Edges): boolean {
  return (
    first.left < second.right &&
    second.left < first.right &&
    first.top < second.bottom &&
    second.top < first.bottom
  )
}

async function readEdges(element: Locator): Promise<Edges> {
  const box = await element.boundingBox()
  if (box === null) {
    throw new Error('the element is not on screen')
  }
  const { x: left, y: top, width, height } = box
  return { left, top, right: left + width, bottom: top + height }
}

/** No two of these boxes share a pixel, and the page does not scroll sideways. */
export async function expectNoOverlap(page: Page, elements: Locator[]) {
  const boxes = await Promise.all(elements.map(readEdges))
  boxes.forEach((first, index) => {
    boxes.slice(index + 1).forEach((second, offset) => {
      expect(
        overlaps(first, second),
        `boxes ${String(index)} and ${String(index + offset + 1)} overlap`,
      ).toBe(false)
    })
  })
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow, 'sideways scroll').toBeLessThanOrEqual(0)
}
