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

const isPhoneBoard = (board: string) => board.startsWith('T')

/** The window a board was drawn for (`canvas.json`). */
function toBoardViewport(board: string) {
  const size = CANVAS.boards[`${board}.dc.html`]
  if (size === undefined) {
    throw new Error(`no board ${board} in canvas.json`)
  }
  return { width: size.w, height: size.h }
}

/** Opens `path` in a window like the board's (phones: touch, no motion). */
export async function openForBoard(
  page: Page,
  board: string,
  path: string,
): Promise<void> {
  await page.setViewportSize(toBoardViewport(board))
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
  await page.evaluate(() => document.fonts.ready)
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
    const piece = drawn(mockup)
    if (isPinned) {
      await pinToCorner(piece)
    }
    return piece.screenshot(style && { style: style.drawn })
  }
  const mockupShot = await shootMockup()
  // TEMPORARY diagnosis of the Linux runner.
  if (label.endsWith('rows')) {
    const found = await page.evaluate(
      async (images) => {
        const [left, right] = await Promise.all(
          images.map(async (data) => {
            const image = new Image()
            image.src = `data:image/png;base64,${data}`
            await image.decode()
            const canvas = new OffscreenCanvas(image.width, image.height)
            const context2d = canvas.getContext('2d')!
            context2d.drawImage(image, 0, 0)
            return context2d.getImageData(0, 0, image.width, image.height)
          }),
        )
        const out = [`${left!.width}x${left!.height} ${right!.width}x${right!.height}`]
        for (let at = 0; at < left!.data.length; at += 4) {
          const one = [0, 1, 2].map((c) => left!.data[at + c]!)
          const two = [0, 1, 2].map((c) => right!.data[at + c]!)
          if (one.some((value, c) => Math.abs(value - two[c]!) > 12)) {
            const pixel = at / 4
            out.push(`${pixel % left!.width},${Math.floor(pixel / left!.width)} ${one.join('.')}/${two.join('.')}`)
          }
        }
        return out.slice(0, 120).join(' | ')
      },
      [mockupShot.toString('base64'), liveShot.toString('base64')],
    )
    console.log(`DIAG ${label} ${found}`)
  }
  await expectFramesToOverlay({
    context,
    label,
    liveShot,
    mockupShot,
    shootMockup,
    masks: [],
  })
}
