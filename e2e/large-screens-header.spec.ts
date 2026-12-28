import { expect, type Locator, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { openMockupFrame } from './visual/mockup-page'
import { LARGE_VIEWPORT } from './visual/page-fidelity'

test.beforeAll(publishSeedNote)

/**
 * The header on large screens (block 9, G2): the boards' frame is 90rem wide
 * and centred, so the logo starts and the last control ends on
 * `max(6rem, 50% - 39rem)` from each edge, on every page. The pixel specs
 * mask the header (the shared one differs from each board's in its
 * controls), so its two edges are measured here against the boards.
 */
const PAGES = [
  { path: '/', board: 'HomeGrande' },
  { path: '/lavori', board: 'LavoriGrande' },
  { path: '/percorso', board: 'PercorsoGrande' },
  { path: '/lavori/leco', board: 'LecoGrande' },
  { path: '/note', board: 'NoteGrande' },
  { path: '/note/review-agenti', board: 'NotaGrande' },
  { path: '/questa-pagina-non-esiste', board: 'NotFoundGrande' },
]

/** Only Home is drawn at these sizes; the header is the same on every page. */
const SIZES = [
  { viewport: { width: 1920, height: 1080 }, board: 'HomeFullHD' },
  { viewport: LARGE_VIEWPORT, board: undefined },
  { viewport: { width: 3440, height: 1440 }, board: 'HomeUltra' },
]

/** Where the first thing in the header starts and the last one ends. */
function readHeaderEdges(header: Locator) {
  return header.evaluate((root) => {
    const boxes = [...root.querySelectorAll('*')]
      .map((element) => element.getBoundingClientRect())
      .filter((box) => box.width > 0 && box.height > 0)
    return {
      left: Math.min(...boxes.map((box) => box.left)),
      right: Math.max(...boxes.map((box) => box.right)),
    }
  })
}

for (const size of SIZES) {
  for (const { path, board } of PAGES) {
    test(`the header of ${path} at ${String(size.viewport.width)}px stands on the board's frame`, async ({
      page,
      context,
    }) => {
      await page.setViewportSize(size.viewport)
      await page.goto(path)
      const header = page.locator('.astryx-top-nav')
      await expect(header).toBeVisible()
      const mockup = await context.newPage()
      await mockup.setViewportSize(size.viewport)
      await openMockupFrame(mockup, size.board ?? board, 0, {
        state: { open: false },
      })
      const drawn = await readHeaderEdges(mockup.locator('header').first())
      const live = await readHeaderEdges(header)
      expect(live.left, 'logo').toBeCloseTo(drawn.left, 0)
      expect(live.right, 'last control').toBeCloseTo(drawn.right, 0)
    })
  }
}
