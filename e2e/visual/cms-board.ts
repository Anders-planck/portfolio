import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  type Browser,
  expect,
  type Locator,
  type Page,
  test,
} from '@playwright/test'

import { waitForEntrances } from '../stillness.fixture'
import { FREEZE_MOTION_CSS, openMockupFrame } from './mockup-page'
import { expectFramesToOverlay } from './page-fidelity'
import { PHONE } from './phone-board'
import type { MaskedArea } from './pixel-diff'

/**
 * A CMS page against its board (docs/redesign/design/cms), rendered in the
 * same run and compared pixel by pixel with the public pages' margin. Boards
 * whose name starts with `T` are the phone ones. README.md in
 * src/shared/ui/cms says how to use it.
 */

const CANVAS = JSON.parse(
  readFileSync(
    join(process.cwd(), 'docs/redesign/design/cms/canvas.json'),
    'utf8',
  ),
) as { boards: Record<string, { w: number; h: number; page: string }> }

const isPhoneBoard = (board: string) =>
  CANVAS.boards[`${board}.dc.html`]?.page === 'telefono'

/**
 * Chromium on Linux draws a native select's arrow and right corners its own
 * way: there its last 28px are cut out of both pictures. On macOS nothing is.
 */
const ARROWS_CSS = `select, .astryx-selector {
  mask-image: linear-gradient(90deg, #000 calc(100% - 28px), #0000 0) !important
}`

/** Called on the page and on the board, before each is pictured. */
export async function cutSelectArrows(page: Page): Promise<void> {
  if (process.platform === 'linux') {
    await page.addStyleTag({ content: ARROWS_CSS })
  }
}

/** The window a board was drawn for (`canvas.json`). */
function toBoardViewport(board: string) {
  const size = CANVAS.boards[`${board}.dc.html`]
  if (size === undefined) {
    throw new Error(`no board ${board} in canvas.json`)
  }
  return { width: size.w, height: size.h }
}

/**
 * What a phone context has (`hasTouch`, `isMobile`), on a page already open:
 * the theme has rules for `(pointer: coarse)`, and a narrow window with a
 * mouse does not show them. Chromium only, as the comparisons are.
 */
async function toPhone(
  page: Page,
  viewport: { width: number; height: number },
) {
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await session.send('Emulation.setDeviceMetricsOverride', {
    ...viewport,
    deviceScaleFactor: 1,
    mobile: true,
  })
}

/** Opens `path` in a window like the board's (phones: touch, no motion). */
export async function openForBoard(
  page: Page,
  board: string,
  path: string,
): Promise<void> {
  const viewport = toBoardViewport(board)
  await page.setViewportSize(viewport)
  if (isPhoneBoard(board)) {
    await toPhone(page, viewport)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(path)
}

/**
 * Rewrites texts of the board where the screen says something else on purpose
 * (its own message, a value the backend has not got): every text must be
 * there, so a list of differences cannot outlive the board.
 */
export async function writeBoardTexts(
  mockup: Page,
  texts: readonly (readonly [from: string, to: string])[],
): Promise<void> {
  const missing = await mockup.evaluate((pairs) => {
    const nodes: Text[] = []
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    )
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      nodes.push(node as Text)
    }
    return pairs.flatMap(([from, to]) => {
      const node = nodes.find((text) => text.data.trim() === from)
      if (node === undefined) {
        return [from]
      }
      node.data = node.data.replace(from, to)
      return []
    })
  }, texts)
  expect(missing, 'texts the board no longer has').toEqual([])
}

const STICKY_MENU_CSS =
  '.root > .nav { position: sticky; top: 0; align-self: flex-start; height: 100vh }'

export async function expectToOverlayCmsBoard({
  page,
  browser,
  board,
  label = board,
  state,
  prepare,
  masks = [],
}: {
  page: Page
  browser: Browser
  /** The board's file name, without `.dc.html`. */
  board: string
  label?: string
  /** The board component's state, e.g. `{ i: 0 }` for its first panel. */
  state?: Record<string, unknown>
  /** Writes into the board what the screen says differently, and why. */
  prepare?: (mockup: Page) => Promise<void>
  /** Real data only, each with its reason where it is passed. */
  masks?: MaskedArea[]
}): Promise<void> {
  const viewport = toBoardViewport(board)
  await waitForEntrances(page)
  await page.addStyleTag({ content: FREEZE_MOTION_CSS })
  await cutSelectArrows(page)
  await page.evaluate(() => document.fonts.ready)
  // The board is drawn from the top. A click on a row near the fold can
  // scroll the window a few pixels, and a full-page picture then draws the
  // sticky menu and panel that much lower.
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })
  const liveShot = await page.screenshot({ fullPage: true })
  const { baseURL } = test.info().project.use
  const context = await browser.newContext({
    ...(isPhoneBoard(board) ? { ...PHONE, ...PHONE.contextOptions } : {}),
    viewport,
    ...(baseURL !== undefined && { baseURL }),
  })
  const shootMockup = async () => {
    const mockup = await context.newPage()
    await openMockupFrame(mockup, `cms/${board}`, 0, {
      ...(state && { state }),
    })
    await cutSelectArrows(mockup)
    // The boards' menu stretches with the page; ours stays in the window.
    if (!isPhoneBoard(board)) {
      await mockup.addStyleTag({ content: STICKY_MENU_CSS })
    }
    await prepare?.(mockup)
    return mockup.screenshot({ fullPage: true })
  }
  const mockupShot = await shootMockup()
  await expectFramesToOverlay({
    context,
    label,
    liveShot,
    mockupShot,
    shootMockup,
    masks,
  })
}

/**
 * Where a piece starts depends on what is above it on each page, and a half
 * pixel changes how its text is drawn: both are pinned to the same corner.
 * Pinned, the piece hides the rest of its page, which is compared whole in
 * the board's own shots: Progetto and TProgettoD in cms-progetto-fidelity
 * (Progetto -1…8, TProgettoD 0–8), Pagine, TPagine and TPagineD in
 * cms-pagine-fidelity, ProgettiElimina in cms-projects-fidelity («Progetti
 * matches ProgettiElimina», state 10); in cms-qualita, a phone sheet's page
 * behind in the list shots (TFonti, TRegole, TTraduzioni) and its frame in
 * `readFrame`.
 */
const pinToCorner = (piece: Locator) =>
  piece.evaluate((element: HTMLElement) => {
    const box = element.getBoundingClientRect()
    const width = box.width
    // A whole height, so no row of what is behind shows under the piece.
    const height = Math.ceil(box.height)
    Object.assign(element.style, {
      position: 'fixed',
      inset: '0 auto auto 0',
      zIndex: '2147483647',
      margin: '0',
      boxSizing: 'border-box',
      width: `${String(width)}px`,
      height: `${String(height)}px`,
      backgroundColor: '#fff',
      // Blanks what would show through its rounded corners.
      boxShadow: '0 0 0 100vmax #fff',
    })
  })

/**
 * One piece of a screen against the same piece of a board: a list, a panel's
 * head, a dialog. For parts whose screen is not built yet, so the rest of the
 * page is not comparable.
 */
export async function expectPartToOverlay({
  page,
  browser,
  board,
  label,
  state,
  live,
  drawn,
  style,
  hovered,
  hoveredDrawn,
  prepare,
  isPinned = true,
}: {
  page: Page
  browser: Browser
  board: string
  label: string
  /** A row of the live piece the pointer rests on, once the piece is pinned. */
  hovered?: Locator
  /** The board's row under the pointer, as `hovered`. */
  hoveredDrawn?: (mockup: Page) => Locator
  /** A dialog is already at the same place on both pages. */
  isPinned?: boolean
  state?: Record<string, unknown>
  live: Locator
  drawn: (mockup: Page) => Locator
  /** Hides what is behind the piece (a dialog's rounded corners show it). */
  style?: { live: string; drawn: string }
  /** What the spec writes into the board (its data), before the shot. */
  prepare?: (mockup: Page) => Promise<void>
}): Promise<void> {
  await waitForEntrances(page)
  await page.addStyleTag({ content: FREEZE_MOTION_CSS })
  await cutSelectArrows(page)
  await page.evaluate(() => document.fonts.ready)
  if (isPinned) {
    await pinToCorner(live)
  }
  await hovered?.hover()
  const liveShot = await live.screenshot(style && { style: style.live })
  const { baseURL } = test.info().project.use
  const context = await browser.newContext({
    ...(isPhoneBoard(board) ? { ...PHONE, ...PHONE.contextOptions } : {}),
    viewport: toBoardViewport(board),
    ...(baseURL !== undefined && { baseURL }),
  })
  const shootMockup = async () => {
    const mockup = await context.newPage()
    await openMockupFrame(mockup, `cms/${board}`, 0, {
      ...(state && { state }),
    })
    await cutSelectArrows(mockup)
    await prepare?.(mockup)
    const piece = drawn(mockup)
    if (isPinned) {
      await pinToCorner(piece)
    }
    await hoveredDrawn?.(mockup).hover()
    return piece.screenshot(style && { style: style.drawn })
  }
  const mockupShot = await shootMockup()
  await expectFramesToOverlay({
    context,
    label,
    liveShot,
    mockupShot,
    shootMockup,
    masks: [],
  })
}
