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

/** No two of these boxes share a pixel, and the page does not scroll sideways. */
export async function expectNoOverlap(page: Page, elements: Locator[]) {
  const boxes = await Promise.all(
    elements.map((element) => element.boundingBox()),
  )
  boxes.forEach((first, index) => {
    boxes.slice(index + 1).forEach((second, offset) => {
      expect(
        first !== null &&
          second !== null &&
          (first.x + first.width <= second.x ||
            second.x + second.width <= first.x ||
            first.y + first.height <= second.y ||
            second.y + second.height <= first.y),
        `boxes ${String(index)} and ${String(index + offset + 1)} overlap`,
      ).toBe(true)
    })
  })
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow, 'sideways scroll').toBeLessThanOrEqual(0)
}
