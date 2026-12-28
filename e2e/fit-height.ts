import { type Browser, type Page, test } from '@playwright/test'

import { openMockupFrame } from './visual/mockup-page'
import { PHONE } from './visual/phone-board'

/** Grows the window until nothing is left to scroll; gives its height. */
async function toFitHeight(page: Page, isRoundedUp = false): Promise<number> {
  const size = page.viewportSize() ?? { width: 0, height: 0 }
  let height = size.height
  // Panels fill in as their queries answer, over a socket no load state sees:
  // the height must hold for a few reads in a row.
  let quiet = 0
  for (let pass = 0; pass < 20 && quiet < 3; pass += 1) {
    const hidden = await page.evaluate(async () => {
      await new Promise((done) => {
        setTimeout(done, 150)
      })
      const panels = document.querySelectorAll(
        'aside, aside *, dialog, dialog *, .sheet, .sheet *, .dlg *',
      )
      return Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        ...[...panels].map((element) =>
          /auto|scroll/.test(getComputedStyle(element).overflowY)
            ? element.scrollHeight - element.clientHeight
            : 0,
        ),
      )
    })
    quiet = hidden <= 0 ? quiet + 1 : 0
    if (hidden > 0) {
      height += hidden
      await page.setViewportSize({ width: size.width, height })
    }
  }
  // A board's own height ends between two pixels: a little air lets both
  // panels pin their footer to the same window edge.
  if (height > size.height && size.width >= 768) {
    height += 2
    await page.setViewportSize({ width: size.width, height })
  }
  // scrollHeight drops a fraction of a pixel: a board 1087.3px tall stays in
  // a 1087px window, its pinned footer pushed below the edge.
  const whole = await page.evaluate(() =>
    Math.ceil(document.documentElement.getBoundingClientRect().height),
  )
  if (isRoundedUp && whole > height) {
    height = whole
    await page.setViewportSize({ width: size.width, height })
  }
  return height
}

/**
 * A board's panel grows with its fields, ours scrolls inside the window: both
 * are shot in a window as tall as the board needs, with what the spec writes
 * into it. The height comes from the board, never from the page under test.
 */
export async function toBoardWindow(
  page: Page,
  {
    browser,
    board,
    state,
    prepare,
    isRoundedUp = false,
  }: {
    browser: Browser
    board: string
    /** The open panel `i`; none keeps the board's own first state. */
    state?: number
    prepare: (mockup: Page) => Promise<void>
    /**
     * The board ends between two pixels with its footer pinned to the bottom:
     * the window takes the last pixel whole. Not for every board: a centred
     * dialog (PubblicaFallita-4) is drawn for the window cut short.
     */
    isRoundedUp?: boolean
  },
): Promise<number> {
  // The window `openForBoard` gave, the board's own: read before it grows.
  const viewport = page.viewportSize() ?? { width: 0, height: 0 }
  const isPhone = board.startsWith('T')
  // The page's queries are answered once its height holds still.
  await toFitHeight(page)
  const { baseURL } = test.info().project.use
  const context = await browser.newContext({
    ...(isPhone ? { ...PHONE, ...PHONE.contextOptions } : {}),
    viewport,
    ...(baseURL !== undefined && { baseURL }),
  })
  const mockup = await context.newPage()
  await openMockupFrame(
    mockup,
    `cms/${board}`,
    0,
    // The board component calls its open panel `i`.
    state === undefined ? {} : { state: Object.fromEntries([['i', state]]) },
  )
  await prepare(mockup)
  const height = await toFitHeight(mockup, isRoundedUp)
  await context.close()
  await page.setViewportSize({ width: viewport.width, height })
  return height
}

/** A sheet that slid in is rastered whole, as the board's still one is. */
export const SHEET_LAUNCH_ARGS = [
  '--disable-partial-raster',
  '--disable-gpu-compositing',
]
