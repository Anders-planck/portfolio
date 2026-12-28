import { expect, type Page, test } from '@playwright/test'

/**
 * From 1024px the footer's content sits in the frame like the header's: the
 * wordmark starts where the header's does, the last link ends where the
 * header's last control does. Its background and line stay full width.
 */
const PAGES = [
  '/',
  '/lavori',
  '/note',
  '/note/review-agenti',
  '/percorso',
  '/lavori/leco',
  '/pagina-che-non-esiste',
]

const VIEWPORTS = [
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 2560, height: 1440 },
]

async function readFrameEdges(page: Page) {
  // What the header shows, without its full-width bars: from the wordmark to
  // the last control (or the reading counter, which follows it).
  const header = await page.getByRole('banner').evaluate((root) => {
    const boxes = [...root.querySelectorAll('*')]
      .map((element) => element.getBoundingClientRect())
      .filter(
        (box) =>
          box.width > 0 && box.height > 0 && box.width < window.innerWidth / 2,
      )
    return {
      left: Math.min(...boxes.map((box) => box.left)),
      right: Math.max(...boxes.map((box) => box.right)),
    }
  })
  const links = page.getByRole('contentinfo').getByRole('link')
  await expect(links.first()).toBeVisible()
  const first = await links.first().boundingBox()
  const last = await links.last().boundingBox()
  const footer = await page.getByRole('contentinfo').boundingBox()
  return {
    header: [Math.round(header.left), Math.round(header.right)],
    footer: [
      Math.round(first?.x ?? 0),
      Math.round((last?.x ?? 0) + (last?.width ?? 0)),
    ],
    footerWidth: footer?.width,
  }
}

for (const viewport of VIEWPORTS) {
  test.describe(`the footer at ${String(viewport.width)}×${String(viewport.height)}`, () => {
    test.use({ viewport })

    for (const path of PAGES) {
      test(`${path} keeps the footer in the header's frame`, async ({
        page,
      }) => {
        await page.goto(path)
        const edges = await readFrameEdges(page)
        expect(edges.footer).toEqual(edges.header)
        expect(edges.footerWidth).toBe(viewport.width)
      })
    }
  })
}

test.describe('the footer with reduced motion', () => {
  test.use({
    viewport: { width: 1440, height: 900 },
    contextOptions: { reducedMotion: 'reduce' },
  })

  test("/ keeps the footer in the header's frame", async ({ page }) => {
    await page.goto('/')
    const edges = await readFrameEdges(page)
    expect(edges.footer).toEqual(edges.header)
  })
})

for (const path of ['/', '/en', '/fr', '/de']) {
  test(`at 1024px ${path} fits the footer without scrolling sideways`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await page.goto(path)
    await expect(page.getByRole('contentinfo')).toBeVisible()
    const pageWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    )
    expect(pageWidth).toBeLessThanOrEqual(1024)
  })
}
