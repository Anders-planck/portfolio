import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import type { Browser, Locator, Page } from '@playwright/test'

/**
 * Visual fidelity checks of a CMS screen against its mockup
 * (`docs/redesign/design/*.dc.html`): the mockup file and the live screen are
 * rendered in the same run at 1440x900 and their computed values are
 * measured with the same function (the pixels are compared in
 * `fidelity-diff.ts`).
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const DESIGN_DIR = resolve(HERE, '../docs/redesign/design')
/** Where the "mockup | after" PNGs go; the review copies them to its notes folder. */
const OUT_DIR = resolve(HERE, '../test-results/fidelity')

export const VIEWPORT = { width: 1440, height: 900 }

/** What a measure reads on each side: the same parts, named by that side's markup. */
export interface Parts {
  root: string
  title: string
  cardTitle: string
  card: string
}

export const MOCKUP_PARTS: Parts = {
  root: '.body',
  title: '.head h1',
  cardTitle: '.card h2',
  card: '.card',
}

export const LIVE_PARTS: Parts = {
  root: '.astryx-layout-content',
  title: 'h1',
  cardTitle: '.astryx-card h2',
  card: '.astryx-card',
}

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

export interface Measure {
  rootWidth: number
  title: Record<string, string>
  cardTitle: Record<string, string>
  card: Record<string, string>
  cards: number
  /** First card's width over the width of the card beside it, if any. */
  splitRatio: number | null
  /** Gap between two cards stacked in a column, and beside each other. */
  gapBelow: number | null
  gapBeside: number | null
  /** Distance from the title's top edge to the first card's top edge. */
  titleToCard: number
  /** Distance from the root's top edge to the title's top edge. */
  rootToTitle: number
}

const TEXT_STYLES = ['font-size', 'font-weight', 'line-height', 'color']
const CARD_STYLES = [
  'padding-top',
  'padding-left',
  'border-top-left-radius',
  'border-top-width',
  'background-color',
]

/** The computed styles of the first element `selector` matches. */
function readStyles(page: Page, selector: string, names: string[]) {
  return page.evaluate(
    ({ target, wanted }) => {
      const element = document.querySelector(target)
      if (element === null) {
        return {}
      }
      const style = getComputedStyle(element)
      return Object.fromEntries(
        wanted.map((name) => [name, style.getPropertyValue(name)]),
      )
    },
    { target: selector, wanted: names },
  )
}

/** The boxes of every element `selector` matches, in the page. */
function readBoxes(page: Page, selector: string): Promise<Box[]> {
  return page.evaluate((target) => {
    return [...document.querySelectorAll(target)].map((element) => {
      const { left, top, width, height } = element.getBoundingClientRect()
      return { left, top, width, height }
    })
  }, selector)
}

/** The distances between the first card and the cards around it. */
function toCardGaps(cards: Box[]) {
  const [first] = cards
  if (first === undefined) {
    return { splitRatio: null, gapBelow: null, gapBeside: null }
  }
  const beside = cards.find((card) => card !== first && card.top === first.top)
  const below = cards.find(
    (card) => card.left === first.left && card.top > first.top,
  )
  return {
    splitRatio: beside === undefined ? null : first.width / beside.width,
    gapBelow:
      below === undefined ? null : below.top - (first.top + first.height),
    gapBeside:
      beside === undefined ? null : beside.left - (first.left + first.width),
  }
}

/** Measures one screen: the computed values the mockup states as tokens. */
export async function measure(page: Page, parts: Parts): Promise<Measure> {
  const [cards, [title], [root]] = await Promise.all([
    readBoxes(page, parts.card),
    readBoxes(page, parts.title),
    readBoxes(page, parts.root),
  ])
  return {
    rootWidth: root?.width ?? 0,
    title: await readStyles(page, parts.title, TEXT_STYLES),
    cardTitle: await readStyles(page, parts.cardTitle, TEXT_STYLES),
    card: await readStyles(page, parts.card, CARD_STYLES),
    cards: cards.length,
    ...toCardGaps(cards),
    titleToCard: (cards[0]?.top ?? 0) - (title?.top ?? 0),
    rootToTitle: (title?.top ?? 0) - (root?.top ?? 0),
  }
}

/** Waits for fonts and for the layout to stop moving. */
export async function settle(page: Page) {
  await page
    .evaluate(async () => {
      await Promise.race([
        document.fonts.ready,
        new Promise((done) => setTimeout(done, 4000)),
      ])
    })
    .catch(() => undefined)
  await page.waitForTimeout(400)
}

/** Opens a mockup file at the review viewport, fonts loaded. */
export async function openMockup(browser: Browser, file: string) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    colorScheme: 'light',
  })
  const page = await context.newPage()
  await page.goto(pathToFileURL(resolve(DESIGN_DIR, file)).href)
  await settle(page)
  return page
}

/** The boxes of the elements that hold real data, relative to `root`. */
export async function maskBoxes(root: Locator, selectors: string[]) {
  const origin = await root.boundingBox()
  if (origin === null) {
    return []
  }
  const boxes: Box[] = []
  for (const selector of selectors) {
    for (const element of await root.locator(selector).all()) {
      const box = await element.boundingBox()
      if (box !== null) {
        boxes.push({
          left: Math.floor(box.x - origin.x),
          top: Math.floor(box.y - origin.y),
          width: Math.ceil(box.width),
          height: Math.ceil(box.height),
        })
      }
    }
  }
  return boxes
}

/** Saves a PNG for the review and returns where it went. */
export function savePng(name: string, data: Buffer) {
  mkdirSync(OUT_DIR, { recursive: true })
  const path = resolve(OUT_DIR, name)
  writeFileSync(path, data)
  return path
}
