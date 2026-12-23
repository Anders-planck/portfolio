import { expect, type Locator, type Page } from '@playwright/test'

import { waitForStillness } from '../stillness.fixture'

/**
 * The site's stand-ins for Figtree while it loads (`globals.css`): they draw
 * nothing once it has, and the mockups, which load it first, do not name them.
 */
const STAND_INS = '"Figtree Fallback", "Figtree Fallback DejaVu", '

/** The computed values of one element, read the same way on both pages. */
export function readStyles(element: Locator, properties: string[]) {
  return element.evaluate(
    (node, { names, standIns }) =>
      Object.fromEntries(
        names.map((name) => [
          name,
          getComputedStyle(node).getPropertyValue(name).replace(standIns, ''),
        ]),
      ),
    { names: properties, standIns: STAND_INS },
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

export async function readEdges(element: Locator): Promise<Edges> {
  const box = await element.boundingBox()
  if (box === null) {
    throw new Error('the element is not on screen')
  }
  const { x: left, y: top, width, height } = box
  return { left, top, right: left + width, bottom: top + height }
}

/** What an element's visible content covers, wherever its own box ends. */
export function readContentEdges(element: Locator): Promise<Edges> {
  return element.evaluate((node) => {
    const rects = [...node.querySelectorAll('*')]
      .filter((child) => child.checkVisibility({ opacityProperty: true }))
      .map((child) => child.getBoundingClientRect())
      .filter((rect) => rect.width > 0 && rect.height > 0)
    return {
      left: Math.min(...rects.map((rect) => rect.left)),
      top: Math.min(...rects.map((rect) => rect.top)),
      right: Math.max(...rects.map((rect) => rect.right)),
      bottom: Math.max(...rects.map((rect) => rect.bottom)),
    }
  })
}

export async function readCentre(element: Locator) {
  const { left, top, right, bottom } = await readEdges(element)
  return { left: (left + right) / 2, top: (top + bottom) / 2 }
}

export async function hover(page: Page, element: Locator) {
  const centre = await readCentre(element)
  await page.mouse.move(centre.left, centre.top)
  await waitForStillness(page)
}

/** The properties of the cursor ring the details specs compare. */
export const RING = ['width', 'height', 'background-color', 'border-top-color']

/** The text properties the details specs compare. */
export const TYPE_PROPERTIES = [
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'color',
  'font-family',
]

/** Every pair, live against mockup, is read in the same run. */
export async function expectSameStyles(
  pairs: [name: string, live: Locator, drawn: Locator][],
  properties: string[],
) {
  for (const [name, live, drawn] of pairs) {
    expect(await readStyles(live, properties), name).toEqual(
      await readStyles(drawn, properties),
    )
  }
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
