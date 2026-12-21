import { expect, type Locator, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { scrollToProgress } from './visual/home-frame'
import { FREEZE_MOTION_CSS, openMockupFrame } from './visual/mockup-page'

/**
 * What a share-of-frame threshold cannot see (dots, hairlines, ticks, icons):
 * its computed colour and size, against the mockup's in the same run.
 */
const VIEWPORT = { width: 1440, height: 900 }

type Property =
  | 'backgroundColor'
  | 'borderTop'
  | 'borderLeft'
  | 'color'
  | 'width'
  | 'height'
  /** The painted box, whatever the box sizing. */
  | 'boxHeight'

interface Detail {
  name: string
  progress: number
  /** Where the mockup draws it, when not in this chapter (its dial). */
  mockupProgress?: number
  live: (page: Page) => Locator
  mockup: (page: Page) => Locator
  properties: Property[]
}

/** The values of each element, in document order (each distinct one once). */
async function readComputedStyles(target: Locator, properties: Property[]) {
  const computedStyles = await target.evaluateAll(
    (elements, names) =>
      elements.map((element) => {
        const style = getComputedStyle(element)
        return names
          .map((property) => {
            if (property === 'borderTop' || property === 'borderLeft') {
              const width = style[`${property}Width`]
              return width === '0px'
                ? 'none'
                : `${width} ${style[`${property}Color`]}`
            }
            if (property === 'boxHeight') {
              return `${String(Math.round(element.getBoundingClientRect().height))}px`
            }
            return style[property]
          })
          .join(' ')
      }),
    properties,
  )
  return [...new Set(computedStyles)]
}

/** The Block's parts that paint something: faces, caps and slabs. */
const LIVE_PARTS = '[aria-label="Blocco"] :is([class*="rounded-xs"])'

const CHAPTERS = [0.07, 0.24, 0.43, 0.61, 0.77, 0.92]

const toLiveBar = (page: Page) => page.locator('[data-stage-bar] > :last-child')
const toMockupBar = (page: Page) => page.locator('span[style*="--color-track"]')

const DETAILS: Detail[] = [
  {
    name: 'status dot',
    progress: 0.07,
    live: (page) => page.locator('.astryx-status-dot'),
    mockup: (page) => page.locator('span[style*="width: 8px"]'),
    properties: ['backgroundColor', 'width', 'height'],
  },
  {
    name: 'dial border',
    progress: 0.07,
    live: (page) => page.getByRole('group', { name: 'Capitolo' }),
    mockup: (page) => page.getByRole('group', { name: 'Ruota il blocco' }),
    properties: ['borderTop', 'backgroundColor'],
  },
  {
    name: 'dial chevrons',
    progress: 0.07,
    live: (page) =>
      page.getByRole('group', { name: 'Capitolo' }).locator('svg'),
    mockup: (page) => page.locator('.dial svg'),
    properties: ['color', 'width', 'height'],
  },
  {
    name: 'language pill',
    progress: 0.07,
    live: (page) =>
      page.getByRole('banner').getByRole('button', { name: /IT/ }),
    mockup: (page) => page.getByRole('link', { name: 'Lingua: italiano' }),
    properties: ['backgroundColor', 'height'],
  },
  // The dial is masked whole where the mockup has none: the same dial as in
  // its first chapter.
  ...[0.24, 0.43, 0.61, 0.77].flatMap((progress): Detail[] => [
    {
      name: 'dial fill, border and height',
      progress,
      mockupProgress: 0.07,
      live: (page) => page.getByRole('group', { name: 'Capitolo' }),
      mockup: (page) => page.getByRole('group', { name: 'Ruota il blocco' }),
      properties: ['borderTop', 'backgroundColor', 'boxHeight'],
    },
    {
      name: 'dial buttons',
      progress,
      mockupProgress: 0.07,
      live: (page) =>
        page.getByRole('group', { name: 'Capitolo' }).getByRole('button'),
      mockup: (page) => page.locator('.dial'),
      properties: ['backgroundColor', 'width', 'height'],
    },
  ]),
  {
    name: 'timeline line',
    progress: 0.77,
    live: (page) => page.locator('section[data-active="true"] ol'),
    mockup: (page) => page.locator('ol[style*="border-left"]'),
    properties: ['borderLeft'],
  },
  ...CHAPTERS.flatMap((progress): Detail[] => [
    {
      name: 'face and slab borders',
      progress,
      live: (page) => page.locator(LIVE_PARTS),
      mockup: (page) => page.locator('.face'),
      properties: ['borderTop'],
    },
    {
      name: 'index ticks',
      progress,
      live: (page) =>
        page
          .getByRole('navigation', { name: 'Capitoli' })
          .locator('button > :last-child'),
      mockup: (page) => page.locator('.chap > span'),
      properties: ['backgroundColor', 'width', 'height'],
    },
    {
      name: 'progress track',
      progress,
      live: toLiveBar,
      mockup: toMockupBar,
      properties: ['backgroundColor', 'width', 'height'],
    },
    {
      name: 'progress fill',
      progress,
      live: (page) => toLiveBar(page).locator('> *'),
      mockup: (page) => toMockupBar(page).locator('> *'),
      properties: ['backgroundColor', 'height'],
    },
  ]),
]

for (const progress of CHAPTERS) {
  test(`the small marks at progress ${String(progress)} are the mockup's`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize(VIEWPORT)
    await page.goto('/')
    await expect(findBlock(page)).toBeVisible()
    await page.addStyleTag({ content: FREEZE_MOTION_CSS })
    await scrollToProgress(page, progress)
    await expect(page.locator('section[data-active="true"]')).toBeVisible()
    const { baseURL } = test.info().project.use
    const context = await browser.newContext({
      viewport: VIEWPORT,
      ...(baseURL !== undefined && { baseURL }),
    })
    const mockups = new Map<number, Page>()
    const openMockupAt = async (at: number) => {
      const open = mockups.get(at) ?? (await context.newPage())
      if (!mockups.has(at)) {
        mockups.set(at, open)
        await openMockupFrame(open, 'Home', at)
      }
      return open
    }
    for (const detail of DETAILS.filter((each) => each.progress === progress)) {
      const mockupPage = await openMockupAt(detail.mockupProgress ?? progress)
      const expected = await readComputedStyles(
        detail.mockup(mockupPage),
        detail.properties,
      )
      expect(expected, detail.name).not.toEqual([])
      await expect
        .soft(async () => {
          expect(
            await readComputedStyles(detail.live(page), detail.properties),
          ).toEqual(expected)
        }, detail.name)
        .toPass({ timeout: 3000 })
    }
    await context.close()
  })
}
