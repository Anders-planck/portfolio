import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { type Browser, expect, type Page, test } from '@playwright/test'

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
