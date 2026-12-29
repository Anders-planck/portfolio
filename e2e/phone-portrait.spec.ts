import { expect, type Page, test } from '@playwright/test'

import { FREEZE_MOTION_CSS } from './visual/mockup-page'

/** The projects with a phone board (p-*-mobile), all drawn as ProgettoMobile. */
const PROJECTS = [
  'bussola',
  'comanda',
  'expo',
  'leco',
  'madisoft',
  'parseur',
  'pizzeria',
  'sdk',
  'wortschatz',
]

/** Each page and the portraits its phone board draws (`fai.py`). */
const PAGES = [
  { path: '/', gestures: ['lavora', 'indica', 'ciao'] },
  { path: '/percorso', gestures: ['mappa'] },
  ...PROJECTS.map((slug) => ({
    path: `/lavori/${slug}`,
    // Wortschatz has no figure that is a number, so no figures to stand on.
    gestures:
      slug === 'wortschatz'
        ? ['lavora', 'errore', 'indica']
        : ['numeri', 'lavora', 'errore', 'indica'],
  })),
  // The pieces carry no text: only the words and buttons count.
  { path: '/niente', gestures: ['404'] },
]

const PREFIXES = ['', '/en', '/fr', '/de'] as const
const WIDTHS = [390, 320] as const

/**
 * The visible portraits on the page, each with the text, links and buttons
 * its rectangle covers (none, on the boards).
 */
function readPortraitClashes(page: Page) {
  return page.evaluate(() => {
    // A visually hidden heading sits in a box of one pixel.
    const isClipped = (element: Element) => {
      for (let box: Element | null = element; box; box = box.parentElement) {
        const { width, height } = box.getBoundingClientRect()
        if (width <= 1 && height <= 1) {
          return true
        }
      }
      return false
    }
    const isShown = (element: Element) => {
      if (isClipped(element)) {
        return false
      }
      const style = getComputedStyle(element)
      return (
        style.visibility !== 'hidden' &&
        Number(style.opacity) > 0 &&
        element.closest('[aria-hidden="true"]') === null
      )
    }
    const overlaps = (one: DOMRect, other: DOMRect) =>
      one.left < other.right - 1 &&
      other.left < one.right - 1 &&
      one.top < other.bottom - 1 &&
      other.top < one.bottom - 1
    const boxes: { what: string; box: DOMRect }[] = []
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    )
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement
      if (node.textContent?.trim() && parent && isShown(parent)) {
        const range = document.createRange()
        range.selectNodeContents(node)
        for (const box of range.getClientRects()) {
          boxes.push({ what: node.textContent.trim().slice(0, 40), box })
        }
      }
    }
    for (const control of document.querySelectorAll('a, button')) {
      if (isShown(control)) {
        boxes.push({
          what: `${control.tagName} ${control.textContent.trim().slice(0, 30)}`,
          box: control.getBoundingClientRect(),
        })
      }
    }
    return [...document.querySelectorAll('[data-ritratto]')]
      .filter((portrait) => portrait.getClientRects().length > 0)
      .map((portrait) => {
        const own = portrait.getBoundingClientRect()
        return {
          gesture: portrait.getAttribute('data-ritratto'),
          covers: boxes
            .filter(
              ({ box }) =>
                box.width > 2 && box.height > 2 && overlaps(own, box),
            )
            .map(({ what }) => what),
        }
      })
  })
}

for (const width of WIDTHS) {
  for (const prefix of PREFIXES) {
    for (const { path, gestures } of PAGES) {
      const address = `${prefix}${path === '/' && prefix !== '' ? '' : path}`
      test(`at ${String(width)}px ${address} draws the board's portraits over no text`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 844 })
        await page.goto(address)
        await page.addStyleTag({ content: FREEZE_MOTION_CSS })
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        const clashes = await readPortraitClashes(page)
        // Under 360px the main figure leaves the portrait no room.
        expect(clashes.map(({ gesture }) => gesture)).toEqual(
          width < 360
            ? gestures.filter((gesture) => gesture !== 'numeri')
            : gestures,
        )
        expect(clashes.filter(({ covers }) => covers.length > 0)).toEqual([])
      })
    }
  }
}

for (const width of WIDTHS) {
  test(`at ${String(width)}px the Home's last portrait rests on the footer`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    const portrait = page.locator('[data-ritratto="ciao"]:visible')
    const [portraitBox, footerBox] = await Promise.all([
      portrait.boundingBox(),
      page.getByRole('contentinfo').boundingBox(),
    ])
    expect(
      Math.round(
        (footerBox?.y ?? 0) -
          (portraitBox?.y ?? 0) -
          (portraitBox?.height ?? 0),
      ),
    ).toBe(0)
  })
}
