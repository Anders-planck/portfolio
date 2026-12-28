import { expect, test } from '@playwright/test'

import { LARGE_VIEWPORT, readHeaderEdges } from './visual/page-fidelity'

/**
 * From 1024px up the linear layout is not the phones' one: the mobile boards
 * do not reach a desktop with reduced motion or a wide tablet (issue 29).
 */
const VIEWS = [
  {
    name: 'a desktop with reduced motion',
    use: { viewport: { width: 1440, height: 900 } },
  },
  {
    name: 'a wide tablet',
    use: {
      viewport: { width: 1180, height: 820 },
      hasTouch: true,
      isMobile: true,
    },
  },
]

for (const { name, use } of VIEWS) {
  test.describe(name, () => {
    test.use({ ...use, contextOptions: { reducedMotion: 'reduce' } })

    // Board HomeLineare: the opening's text on the left, the Block beside it.
    test('Home sets the Block beside the opening', async ({ page }) => {
      await page.goto('/')
      const block = await page
        .locator('[role="main"] .select-none')
        .boundingBox()
      const heading = await page
        .getByRole('heading', { level: 1 })
        .boundingBox()
      expect(block?.x).toBeGreaterThan(
        (heading?.x ?? 0) + (heading?.width ?? 0),
      )
      expect(block?.y).toBeLessThan((heading?.y ?? 0) + (heading?.height ?? 0))
    })

    test('Percorso keeps the Block, grey years and no line', async ({
      page,
    }) => {
      await page.goto('/percorso')
      await expect(page.locator('[role="main"] .select-none')).toBeVisible()
      const step = page.locator('section').nth(1)
      await expect(step).toHaveCSS('border-left-width', '0px')
      await expect(step).toHaveCSS('padding-left', '0px')
      const secondary = await page
        .getByRole('heading', { level: 1 })
        .locator('xpath=ancestor::section//p')
        .first()
        .evaluate((lead) => getComputedStyle(lead).color)
      await expect(step.locator('[data-decoration="year"] > *')).toHaveCSS(
        'color',
        secondary,
      )
    })
  })
}

// A coarse pointer with motion allowed: nothing follows a pointer here (board
// HomeLineare), so the slabs lie flat.
test.describe('Home linear, a coarse pointer', () => {
  test.use({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    isMobile: true,
  })

  test("Home's slabs lie flat", async ({ page }) => {
    await page.goto('/')
    const slabs = page.locator('#lavori [role="listitem"] a')
    await expect(slabs.first()).toBeVisible()
    const turns = await slabs.evaluateAll((links) =>
      links.map((link) => {
        const style = getComputedStyle(link)
        return `${style.transform} ${style.rotate}`
      }),
    )
    expect(new Set(turns)).toEqual(new Set(['none none']))
  })
})

/**
 * The linear layout from 1024px up keeps the header's frame (block 9, G5):
 * a chapter's text starts where the logo does, on the four Stage pages, and
 * nothing scrolls sideways. A landscape tablet lands here by its coarse
 * pointer, with motion allowed.
 */
const FRAMED_PAGES = ['/', '/lavori', '/percorso', '/lavori/leco']
const FRAMED_VIEWS = [
  ...[
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
    LARGE_VIEWPORT,
  ].map((viewport) => ({
    name: `reduced motion at ${String(viewport.width)}×${String(viewport.height)}`,
    use: { viewport, contextOptions: { reducedMotion: 'reduce' as const } },
  })),
  {
    name: 'a coarse pointer at 1024×768',
    use: {
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
      isMobile: true,
    },
  },
]

for (const { name, use } of FRAMED_VIEWS) {
  test.describe(`linear, ${name}`, () => {
    test.use(use)

    for (const path of FRAMED_PAGES) {
      test(`${path} starts its text on the logo's edge`, async ({ page }) => {
        await page.goto(path)
        const heading = page.getByRole('main').getByRole('heading', {
          level: 1,
        })
        await expect(heading).toBeVisible()
        const { left: logoLeft } = await readHeaderEdges(
          page.getByRole('navigation', { name: 'Navigazione principale' }),
        )
        const textLeft = (await heading.boundingBox())?.x
        expect(textLeft).toBeCloseTo(logoLeft, 0)
        const pageWidth = await page.evaluate(
          () => document.documentElement.scrollWidth,
        )
        expect(pageWidth, 'no sideways scroll').toBeLessThanOrEqual(
          use.viewport.width,
        )
      })
    }
  })
}

test.describe('Home linear, the header', () => {
  test.use({
    viewport: { width: 1440, height: 900 },
    contextOptions: { reducedMotion: 'reduce' },
  })

  // The reading counter belongs to the immersive layout only.
  test('shows no reading counter', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.getByText(/\d{3} \/ 100/)).toBeHidden()
  })
})

/**
 * Lavori in the linear layout at 1024×768: the slabs are a still grid, so
 * the count says nothing of scrolling them, and the type filter fits beside
 * it in every language, without scrolling inside its row.
 */
const LAVORI_PATHS = ['/lavori', '/en/lavori', '/fr/lavori', '/de/lavori']
const NARROW_LINEAR_VIEWS = FRAMED_VIEWS.filter(
  ({ use }) => use.viewport.width === 1024,
)

for (const { name, use } of NARROW_LINEAR_VIEWS) {
  test.describe(`Lavori linear, ${name}`, () => {
    test.use(use)

    for (const path of LAVORI_PATHS) {
      test(`${path} shows the whole filter and only the count`, async ({
        page,
      }) => {
        await page.goto(path)
        const main = page.getByRole('main')
        const filter = main.getByRole('radiogroup')
        await expect(filter).toBeVisible()
        const row = await filter.evaluate((group) => {
          const container = group.parentElement ?? group
          return {
            scrollWidth: container.scrollWidth,
            clientWidth: container.clientWidth,
          }
        })
        expect(row.scrollWidth, 'the filter fits its row').toBeLessThanOrEqual(
          row.clientWidth,
        )
        const count = main
          .getByRole('heading', { level: 1 })
          .locator('xpath=following-sibling::p[1]')
        await expect(count).toHaveText(/^\d+ \S+$/, { useInnerText: true })
      })
    }
  })
}

/** Home at 1024 in every language: the longest copy still fits the window. */
const HOME_PATHS = ['/', '/en', '/fr', '/de']

for (const { name, use } of NARROW_LINEAR_VIEWS) {
  test.describe(`Home linear, ${name}`, () => {
    test.use(use)

    for (const path of HOME_PATHS) {
      test(`${path} does not scroll sideways`, async ({ page }) => {
        await page.goto(path)
        await expect(
          page.getByRole('main').getByRole('heading', { level: 1 }),
        ).toBeVisible()
        const pageWidth = await page.evaluate(
          () => document.documentElement.scrollWidth,
        )
        expect(pageWidth).toBeLessThanOrEqual(use.viewport.width)
      })
    }
  })
}
