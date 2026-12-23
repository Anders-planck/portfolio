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
) as { boards: Record<string, { w: number; h: number }> }

const isPhoneBoard = (board: string) =>
  CANVAS.boards[`${board}.dc.html`]?.w === 390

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

const readBoxes = () =>
  JSON.stringify(
    [...document.querySelectorAll<HTMLElement>('body *')]
      .filter(
        (element) =>
          element.checkVisibility() &&
          (element.matches('input, select, textarea, button, dialog, aside') ||
            [...element.childNodes].some(
              (node) => node.nodeType === 3 && node.textContent?.trim() !== '',
            )),
      )
      .map((element) => {
        const box = element.getBoundingClientRect()
        return [
          element.tagName,
          element.textContent?.trim().slice(0, 14),
          ...[box.x, box.y, box.width, box.height].map(
            (value) => Math.round(value * 100) / 100,
          ),
        ]
      }),
  )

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
  const liveShot = await page.screenshot({ fullPage: true })
  if (label.startsWith('TProfilo')) {
    console.log(`BOXES ${label} ${String(state?.i)} live ${await page.evaluate(readBoxes)}`)
  }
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
    if (label.startsWith('TProfilo')) {
      console.log(`BOXES ${label} ${String(state?.i)} board ${await mockup.evaluate(readBoxes)}`)
      if (state?.i === -1) {
        for (const clip of [
          { x: 24, y: 832, width: 64, height: 64 },
          { x: 192, y: 160, width: 32, height: 32 },
        ]) {
          for (const [side, target] of [['live', page], ['board', mockup]] as const) {
            const shot = await target.screenshot({ fullPage: true, clip })
            console.log(`CROP ${side} ${String(clip.y)} ${shot.toString('base64')}`)
          }
        }
      }
    }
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
  isPinned = true,
}: {
  page: Page
  browser: Browser
  board: string
  label: string
  /** A row of the live piece the pointer rests on, once the piece is pinned. */
  hovered?: Locator
  /** A dialog is already at the same place on both pages. */
  isPinned?: boolean
  state?: Record<string, unknown>
  live: Locator
  drawn: (mockup: Page) => Locator
  /** Hides what is behind the piece (a dialog's rounded corners show it). */
  style?: { live: string; drawn: string }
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
    const piece = drawn(mockup)
    if (isPinned) {
      await pinToCorner(piece)
    }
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

/** A height with a fraction, as a sheet sized by its content has. */
const SHEET_HEIGHT = 531.66
/** Above the sheet for its shadow, and down past the line under the header. */
const SHADOW_ROOM = 24
const HEAD_ROOM = 96

/** Only `kept` shows, at the given height, on a white page. */
const toSheetAlone = (kept: string, sheet: string) => `
  html, body { background: #fff !important }
  body * { visibility: hidden }
  ${kept}, ${sheet}, ${sheet} * { visibility: visible }
  ${sheet} { height: ${String(SHEET_HEIGHT)}px }
`

/**
 * The top of the phone sheet on screen against the board's: the shadow over
 * it, its header and the line under it, with the veil and nothing else behind.
 */
export async function expectSheetTopToOverlay({
  page,
  browser,
  board,
  label,
  state,
}: {
  page: Page
  browser: Browser
  board: string
  label: string
  state?: Record<string, unknown>
}): Promise<void> {
  await waitForEntrances(page)
  await page.addStyleTag({ content: FREEZE_MOTION_CSS })
  await cutSelectArrows(page)
  await page.evaluate(() => document.fonts.ready)
  const viewport = toBoardViewport(board)
  const clip = {
    // eslint-disable-next-line id-length
    x: 0,
    // eslint-disable-next-line id-length
    y: Math.floor(viewport.height - SHEET_HEIGHT) - SHADOW_ROOM,
    width: viewport.width,
    height: SHADOW_ROOM + HEAD_ROOM,
  }
  const liveShot = await page.screenshot({
    clip,
    style: toSheetAlone('dialog[open]', 'dialog[open]'),
  })
  const context = await browser.newContext({
    ...PHONE,
    ...PHONE.contextOptions,
    viewport,
  })
  const shootMockup = async () => {
    const mockup = await context.newPage()
    await openMockupFrame(mockup, `cms/${board}`, 0, {
      ...(state && { state }),
    })
    await cutSelectArrows(mockup)
    return mockup.screenshot({
      clip,
      style: toSheetAlone('.sheet', '.sheet .dr'),
    })
  }
  await expectFramesToOverlay({
    context,
    label,
    liveShot,
    mockupShot: await shootMockup(),
    shootMockup,
    masks: [],
  })
}
