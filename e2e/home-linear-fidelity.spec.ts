import { expect, type Page, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'
import { openMockupFrame } from './visual/mockup-page'
import {
  expectToOverlayMockup,
  readFooterMask,
  readHeaderMask,
} from './visual/page-fidelity'
import type { MaskedArea } from './visual/pixel-diff'

/**
 * Home in the linear layout from 1024px (reduced motion, or a coarse pointer)
 * against board `sito/HomeLineare`, window by window down the whole page. At
 * 1024 there is no board of its own: the same board is drawn that wide.
 *
 * What differs on purpose, and is not a drift:
 * - The copy is Convex's (the seed): the live text is written into the board,
 *   leaf by leaf, before it is photographed.
 * - The header is the shared one (masked; its own specs check it), with the CV
 *   button the board does not draw; the site footer comes after the board's
 *   end (masked).
 * - The Block is the real one, not the board's drawing: its box and pose are
 *   compared as numbers, its faces are masked.
 */
const BOARD = 'sito/HomeLineare'

const VIEWS = [
  {
    name: '1440×900, reduced motion',
    use: {
      viewport: { width: 1440, height: 900 },
      contextOptions: { reducedMotion: 'reduce' as const },
    },
  },
  {
    name: '1024×768, reduced motion',
    use: {
      viewport: { width: 1024, height: 768 },
      contextOptions: { reducedMotion: 'reduce' as const },
    },
  },
  {
    name: '1024×768, coarse pointer',
    use: {
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
      isMobile: true,
    },
  },
]

/** The board drawn as wide as the window. */
const toBoardAtWidth = (width: number) => (source: string) =>
  source.replace('width: 1440px', `width: ${String(width)}px`)

/**
 * The text of each chapter, leaf by leaf as it is seen: a list item's leaves
 * top to bottom (a slab sets its line over its title, and the board writes
 * them the other way round). With `texts`, writes them in instead, and says
 * where the counts differ. The board's drawing of the Block has words too;
 * the live faces are masked, so they are not copy.
 */
function syncChapterLeaves({
  sectionSelector,
  texts,
}: {
  sectionSelector: string
  texts: string[][] | null
}) {
  const isLeaf = (element: Element) =>
    element.closest('[role="img"]') === null &&
    (element.getClientRects()[0]?.width ?? 0) > 2 &&
    Array.from(element.childNodes).some(
      (node) =>
        node.nodeType === Node.TEXT_NODE &&
        (node.textContent ?? '').trim() !== '',
    )
  const toSeenOrder = (leaves: Element[]) => {
    const itemOf = (leaf: Element) => leaf.closest('li, [role="listitem"]')
    const groups = leaves.reduce<Element[][]>((runs, leaf) => {
      const last = runs.at(-1)
      const lastLeaf = last?.at(-1)
      const isSameItem =
        last !== undefined &&
        lastLeaf !== undefined &&
        itemOf(leaf) !== null &&
        itemOf(leaf) === itemOf(lastLeaf)
      return isSameItem
        ? [...runs.slice(0, -1), [...last, leaf]]
        : [...runs, [leaf]]
    }, [])
    return groups.flatMap((group) =>
      [...group].sort((first, second) => {
        const one = first.getBoundingClientRect()
        const other = second.getBoundingClientRect()
        return Math.round(one.top - other.top) || one.left - other.left
      }),
    )
  }
  const sections = Array.from(document.querySelectorAll(sectionSelector))
  const leavesBySection = sections.map((section) =>
    toSeenOrder(Array.from(section.querySelectorAll('*')).filter(isLeaf)),
  )
  if (texts === null) {
    return {
      texts: leavesBySection.map((leaves) =>
        leaves.map((leaf) => leaf.textContent),
      ),
      problems: [],
    }
  }
  const problems = leavesBySection.flatMap((leaves, sectionIndex) => {
    const count = texts[sectionIndex]?.length ?? 0
    return leaves.length === count
      ? []
      : [
          `chapter ${String(sectionIndex)}: ${String(leaves.length)} on the board, ${String(count)} live`,
        ]
  })
  if (problems.length > 0) {
    return { texts, problems }
  }
  leavesBySection.forEach((leaves, sectionIndex) => {
    leaves.forEach((leaf, leafIndex) => {
      const textNode = Array.from(leaf.childNodes).find(
        (node) =>
          node.nodeType === Node.TEXT_NODE &&
          (node.textContent ?? '').trim() !== '',
      )
      if (textNode !== undefined) {
        textNode.textContent = texts[sectionIndex]?.[leafIndex] ?? ''
      }
    })
  })
  return { texts, problems }
}

async function readLiveCopy(page: Page) {
  const { texts } = await page.evaluate(syncChapterLeaves, {
    sectionSelector: '[data-stage] section[id]',
    texts: null,
  })
  return texts
}

/**
 * Writes the live copy into the board's chapters, gives it the room to scroll
 * as far as the page (whose footer comes after) and scrolls it there.
 */
function writeBoardDifferences(copy: string[][], scrollTop: number) {
  return async (mockup: Page) => {
    const { problems } = await mockup.evaluate(syncChapterLeaves, {
      sectionSelector: 'main > section',
      texts: copy,
    })
    expect(problems).toEqual([])
    await mockup.evaluate((top) => {
      document.body.style.paddingBottom = '100vh'
      window.scrollTo(0, top)
    }, scrollTop)
  }
}

/** The Stage's scene, the box the board's Block stands in. */
const LIVE_BLOCK_FRAME = '[data-stage] section#hero + *'

const readLiveBlockFrame = (page: Page) => page.locator(LIVE_BLOCK_FRAME)

/**
 * Where the Block stands and how it is turned: its box, the Block itself as
 * projected on screen, its size and turn before the projection, and the
 * perspective it is seen in.
 */
function readBlockGeometry({
  frameSelector,
  blockSelector,
  perspectiveSelector,
}: {
  frameSelector: string
  blockSelector: string
  perspectiveSelector: string
}) {
  const one = (selector: string) => {
    const found = document.querySelector(selector)
    if (found === null) {
      throw new Error(`no ${selector}`)
    }
    return found
  }
  const toBox = (element: Element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    return [left, top, width, height].map((value) => Math.round(value * 2) / 2)
  }
  const block = one(blockSelector)
  const { width, height, transform } = getComputedStyle(block)
  return {
    frame: toBox(one(frameSelector)),
    projected: toBox(block),
    size: [width, height],
    transform,
    perspective: getComputedStyle(one(perspectiveSelector)).perspective,
  }
}

for (const { name, use } of VIEWS) {
  test.describe(`Home linear, ${name}`, () => {
    test.use(use)

    test('stands the Block where the board does, turned the same', async ({
      page,
      context,
    }) => {
      await page.goto('/')
      await waitForEntrances(page)
      const live = await page.evaluate(readBlockGeometry, {
        frameSelector: LIVE_BLOCK_FRAME,
        blockSelector: '[data-stage] .select-none > *',
        // The live eye sits on the box around the Block, centred like the
        // board's frame.
        perspectiveSelector: '[data-stage] :has(> .select-none)',
      })
      const board = await context.newPage()
      await openMockupFrame(board, BOARD, 0, {
        rewrite: toBoardAtWidth(use.viewport.width),
      })
      const drawn = await board.evaluate(readBlockGeometry, {
        frameSelector: '[role="img"]',
        blockSelector: '[role="img"] > *',
        perspectiveSelector: '[role="img"]',
      })
      expect(live).toEqual(drawn)
    })

    test('overlays board HomeLineare, window by window', async ({
      page,
      browser,
    }) => {
      const { width, height } = use.viewport
      await page.goto('/')
      await waitForEntrances(page)
      const copy = await readLiveCopy(page)
      const frame = await readLiveBlockFrame(page).boundingBox()
      const contactsBottom = await page
        .locator('section#contatti')
        .evaluate(
          (section) => section.getBoundingClientRect().bottom + window.scrollY,
        )
      const scrollTops = Array.from(
        { length: Math.ceil(contactsBottom / height) },
        (_, windowIndex) => windowIndex * height,
      )
      for (const scrollTop of scrollTops) {
        await page.evaluate((top) => {
          window.scrollTo(0, top)
        }, scrollTop)
        const scrolled = await page.evaluate(() => window.scrollY)
        const masks: MaskedArea[] = [
          await readHeaderMask(page),
          await readFooterMask(page),
          ...(frame === null
            ? []
            : [
                {
                  left: frame.x,
                  top: frame.y - scrolled,
                  width: frame.width,
                  height: frame.height,
                },
              ]),
        ]
        await expectToOverlayMockup({
          page,
          browser,
          label: `home-linear-${String(width)}${use.hasTouch === true ? '-touch' : ''}-${String(scrolled)}`,
          mockup: {
            name: BOARD,
            rewrite: toBoardAtWidth(width),
            prepare: writeBoardDifferences(copy, scrolled),
          },
          masks,
        })
      }
    })
  })
}
