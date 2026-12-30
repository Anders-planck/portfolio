import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import {
  findBlock,
  findChapterIndex,
  findChapterIndexFrame,
  findFrontFace,
  NARROW,
  WIDE,
} from './immersive-stage.fixture'
import { waitForEntrances } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'
import { FREEZE_MOTION_CSS } from './visual/mockup-page'

// The Convex webServer runs `e2e:seedTestDeployment`, which publishes the
// seed Profile and Home once. The CMS specs edit the Percorso title and the
// AI face, so nothing here reads those.

test('Home is server-rendered from the published Profile and chapters', async ({
  request,
}) => {
  const response = await request.get('/')
  expect(response.ok()).toBe(true)
  const html = await response.text()
  expect(html).toContain('Software Engineer @ Madisoft · Ferrara')
  expect(html).toContain('Frontend e full-stack in TypeScript.')
  // A title breaks where the seed says: each line is its own span.
  expect(html).toContain('Gli strati')
  expect(html).toContain('dello stesso lavoro.')
  expect(html).toContain('Ogni lastra è un progetto.')
})

test('Home tells one real case, not two (resolution 12)', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('link', { name: 'Leggi la nota con un caso reale' }),
  ).toBeVisible()
  await expect(page.getByText(/due casi/)).toHaveCount(0)
})

const FIRST_FIVE_PROJECTS = [
  '/lavori/madisoft',
  '/lavori/sdk',
  '/lavori/expo',
  '/lavori/pizzeria',
  '/lavori/leco',
]

test('the linear gallery lists the first five projects in order, as links', async ({
  page,
}) => {
  await page.setViewportSize(NARROW)
  await page.goto('/')
  const slabs = page.locator('#lavori').getByRole('listitem').getByRole('link')
  await expect(slabs).toHaveCount(5)
  expect(
    await slabs.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    ),
  ).toEqual(FIRST_FIVE_PROJECTS)
})

test('in the immersive layout the Block becomes the gallery: five slabs that link to the first five projects', async ({
  page,
}) => {
  await page.setViewportSize(WIDE)
  await page.goto('/#lavori')
  const slabs = findBlock(page).getByRole('link')
  await expect(slabs).toHaveCount(5)
  expect(
    await slabs.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    ),
  ).toEqual(FIRST_FIVE_PROJECTS)
})

// In Lavori the index's «Lavori» lies over the LECO slab (0.33–0.43 of the
// Home at 1440, longer at 1280): the index fades out there, the ‹ › control
// under the Block moves instead.
const OVER_LECO_PROGRESS = 0.38

async function openHomeAt(
  page: Page,
  viewport: { width: number; height: number },
  progress: number,
) {
  await page.setViewportSize(viewport)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  await scrollToProgress(page, progress)
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1280, height: 900 },
]) {
  test(`at ${String(viewport.width)}×${String(viewport.height)} the chapter index fades out in Lavori and a click on «Lavori» reaches the LECO slab`, async ({
    page,
  }) => {
    await openHomeAt(page, viewport, OVER_LECO_PROGRESS)
    const index = findChapterIndex(page)
    const frame = findChapterIndexFrame(page)
    await expect(frame).toHaveCSS('opacity', '0')
    const entry = await index
      .getByRole('button', { name: 'Lavori', exact: true })
      .boundingBox()
    expect(entry).not.toBeNull()
    await page.mouse.click(
      (entry?.x ?? 0) + (entry?.width ?? 0) / 2,
      (entry?.y ?? 0) + (entry?.height ?? 0) / 2,
    )
    await expect(page).toHaveURL(/\/lavori\/leco$/)
  })
}

test('in Lavori, Tab onto the chapter index brings it back, clickable', async ({
  page,
}) => {
  await openHomeAt(page, WIDE, OVER_LECO_PROGRESS)
  const index = findChapterIndex(page)
  const frame = findChapterIndexFrame(page)
  await expect(frame).toHaveCSS('opacity', '0')
  await page.getByRole('button', { name: 'Capitolo successivo' }).focus()
  await page.keyboard.press('Tab')
  await expect(index.getByRole('button').first()).toBeFocused()
  await expect(frame).toHaveCSS('opacity', '1')
  const lavori = index.getByRole('button', { name: 'Lavori', exact: true })
  expect(
    await lavori.evaluate((button) => {
      const { left, top, width, height } = button.getBoundingClientRect()
      return button.contains(
        document.elementFromPoint(left + width / 2, top + height / 2),
      )
    }),
  ).toBe(true)
})

test('in the other chapters the chapter index stays shown', async ({
  page,
}) => {
  for (const progress of [0.07, 0.24, 0.61, 0.77, 0.92]) {
    await openHomeAt(page, WIDE, progress)
    await expect(findChapterIndexFrame(page)).toHaveCSS('opacity', '1')
  }
})

// A short window (1366×768 laptops give the site about 1366×650): in Lavori
// the copy, the slabs, the ‹ › control and the slab hint keep apart, from
// the chapter's start to its end, still and with the motion frozen.
const SHORT_GAP_PX = 12

/** The pairs closer than `SHORT_GAP_PX`, with their gap in px. */
function readCrowdedPairs(page: Page) {
  return page.evaluate((minimum) => {
    const readBox = (element: Element | null | undefined) =>
      element?.getBoundingClientRect()
    const lavori = document.querySelector('#lavori')
    const hint = document.querySelector('[data-slab-hint]')
    const lavoriParts = {
      link: readBox(
        Array.from(lavori?.querySelectorAll('a') ?? []).find((anchor) =>
          anchor.textContent.includes('Tutti i lavori'),
        ),
      ),
      title: readBox(lavori?.querySelector('h2')),
      control: readBox(
        document.querySelector('[role="group"][aria-label="Capitolo"]'),
      ),
      hint: hint?.checkVisibility() === true ? readBox(hint) : undefined,
    }
    const slabs = Array.from(
      document.querySelectorAll('[role="group"][aria-label="Blocco"] a'),
      (slab) => slab.getBoundingClientRect(),
    )
    const pairs: [string, DOMRect | undefined, DOMRect | undefined][] = [
      ...slabs.flatMap(
        (slab, index): [string, DOMRect | undefined, DOMRect | undefined][] => [
          [`link–slab ${String(index + 1)}`, lavoriParts.link, slab],
          [`title–slab ${String(index + 1)}`, lavoriParts.title, slab],
          [`slab ${String(index + 1)}–control`, slab, lavoriParts.control],
        ],
      ),
      ['control–hint', lavoriParts.control, lavoriParts.hint],
    ]
    return pairs.flatMap(([name, first, second]) => {
      if (first === undefined || second === undefined) {
        return []
      }
      const gap = Math.round(
        Math.max(
          first.left - second.right,
          second.left - first.right,
          first.top - second.bottom,
          second.top - first.bottom,
        ),
      )
      return gap < minimum ? [`${name}: ${String(gap)}`] : []
    })
  }, SHORT_GAP_PX)
}

for (const viewport of [
  { width: 1366, height: 640 },
  { width: 1366, height: 650 },
  { width: 1280, height: 720 },
  { width: 1366, height: 740 },
  { width: 1440, height: 789 },
]) {
  for (const progress of [0.335, 0.43, 0.52]) {
    test(`at ${String(viewport.width)}×${String(viewport.height)}, ${String(progress)} through the Home, the Lavori copy, slabs, control and hint keep ${String(SHORT_GAP_PX)}px apart`, async ({
      page,
    }) => {
      await openHomeAt(page, viewport, progress)
      await page.addStyleTag({ content: FREEZE_MOTION_CSS })
      await expect(findBlock(page).getByRole('link')).toHaveCount(5)
      expect(await readCrowdedPairs(page)).toEqual([])
    })
  }
}

test('the timeline is in chronological order', async ({ page }) => {
  await page.goto('/')
  const steps = page.locator('#percorso').getByRole('listitem')
  await expect(steps).toHaveCount(4)
  await expect(steps.first()).toContainText('2020 — 2025')
  await expect(steps.last()).toContainText('apr 2026 — oggi')
})

test('in the immersive layout the faces are buttons that turn the Block, with no axe violations', async ({
  page,
}) => {
  await page.setViewportSize(WIDE)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  await expect(findFrontFace(page)).toContainText('Frontend')

  // The face opposite is out of the pointer's reach: the keyboard presses it.
  await findBlock(page)
    .getByRole('button', { name: /Mobile nativo/ })
    .press('Enter')
  await expect(findFrontFace(page)).toContainText('Mobile nativo')
  await waitForEntrances(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('a narrow screen gets the linear Home, with no axe violations', async ({
  page,
}) => {
  await page.setViewportSize(NARROW)
  await page.goto('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Software Engineer.' }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(5)
  await expect(findBlock(page)).toHaveCount(0)
  await waitForEntrances(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('SSR head links globals.css first, then the portfolio theme', async ({
  request,
}) => {
  const html = await (await request.get('/')).text()
  const head = html.slice(0, html.indexOf('</head>'))
  const hrefs = [
    ...head.matchAll(/<link rel="stylesheet" href="([^"]+)"/g),
  ].flatMap((match) => match[1] ?? [])

  // globals.css declares the cascade-layer order, so it must come first.
  expect(hrefs[0]).toMatch(/\/assets\/globals-[^/]+\.css$/)

  const sheets = await Promise.all(
    hrefs.map(async (href) => (await request.get(href)).text()),
  )
  const themeIndex = sheets.findIndex((css) =>
    css.includes('data-astryx-theme=portfolio'),
  )
  expect(themeIndex).toBeGreaterThan(0)
})

test('Home shows the published Profile and has no axe violations', async ({
  page,
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Software Engineer.' }),
  ).toBeVisible()
  await expect(
    page.getByRole('main').getByRole('link', { name: 'GitHub' }),
  ).toHaveAttribute('href', 'https://github.com/Anders-planck')

  await waitForEntrances(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('the footer carries the published contacts', async ({ page }) => {
  await page.goto('/de')
  await expect(
    page.getByRole('contentinfo').getByRole('link', { name: 'GitHub' }),
  ).toHaveAttribute('href', 'https://github.com/Anders-planck')
})

for (const [path, longWord] of [
  ['/de', 'Kontrollierte'],
  ['/fr#lavori', 'Commandes'],
] as const) {
  test(`the Block never splits a word of its faces: «${longWord}» at ${path}`, async ({
    page,
  }) => {
    await page.setViewportSize(WIDE)
    await page.goto(path)
    const title = page
      .locator('.leading-face-label', { hasText: new RegExp(`^${longWord} `) })
      .filter({ visible: true })

    // No lines at all until the Block has its place on the page.
    await expect
      .poll(() =>
        title.evaluateAll(
          (titles, wordLength) =>
            titles.map(({ firstChild }) => {
              if (firstChild === null) return 0
              const range = document.createRange()
              range.setStart(firstChild, 0)
              range.setEnd(firstChild, wordLength)
              return range.getClientRects().length
            }),
          longWord.length,
        ),
      )
      .toEqual([1])
  })
}
