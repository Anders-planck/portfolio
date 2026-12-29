import { expect, type Page, type Route, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { waitForEntrances } from './stillness.fixture'
import { openMockupFrame, unfreezeMockup } from './visual/mockup-page'
import {
  expectNoOverlap,
  expectSameStyles,
  readStyles,
  TYPE_PROPERTIES,
} from './visual/page-checks'

const VIEWPORT = { width: 1440, height: 900 }

const ENTRY = [
  'padding-top',
  'padding-left',
  'border-left-width',
  'border-left-color',
  'color',
  'font-size',
  'font-weight',
]

test.beforeAll(publishSeedNote)

async function openNote(page: Page) {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/note/review-agenti')
  await waitForEntrances(page)
}

/** The live page and the mockup at the same size, both at the top. */
async function openBoth(page: Page) {
  await openNote(page)
  const mockup = await page.context().newPage()
  await mockup.setViewportSize(VIEWPORT)
  await openMockupFrame(mockup, 'Nota', 0)
  // The entry the mockup's script marks at the top.
  await mockup.evaluate(() => {
    document.querySelector('[data-toc]')?.setAttribute('data-active', 'true')
  })
  return mockup
}

const entry = (page: Page, index: number) =>
  page.locator('.astryx-outline-item').nth(index)

test('Nota computes the mockup’s type, boxes and small marks', async ({
  page,
}) => {
  const mockup = await openBoth(page)
  const article = page.getByRole('article')
  const aside = article.locator('.astryx-card').first()
  const quote = article.locator('.astryx-card', { hasText: 'In una frase' })
  await expectSameStyles(
    [
      ['title', article.locator('h1'), mockup.locator('article h1')],
      [
        'lede',
        article.getByText(/^Uso gli agenti/),
        mockup.locator('article > p').first(),
      ],
      [
        'section',
        article.locator('h2').first(),
        mockup.locator('article h2').first(),
      ],
      [
        'paragraph',
        article.getByText(/^Appoggiarsi solo/),
        mockup.locator('#perche + p'),
      ],
      [
        'case title',
        aside.locator('h2'),
        mockup.locator('article aside strong'),
      ],
      ['case text', aside.locator('p'), mockup.locator('article aside p')],
    ],
    TYPE_PROPERTIES,
  )
  await expectSameStyles(
    [['case', aside, mockup.locator('article aside')]],
    ['background-color', 'border-radius'],
  )
  await expectSameStyles(
    [['quote', quote, mockup.locator('article > div').first()]],
    ['background-color', 'border-radius'],
  )
  await expectSameStyles(
    [
      ['entry at the top', entry(page, 0), mockup.locator('[data-toc]').nth(0)],
      ['other entry', entry(page, 1), mockup.locator('[data-toc]').nth(1)],
    ],
    ENTRY,
  )
  // The reading line is too thin for the pixel share.
  await expectSameStyles(
    [
      [
        'reading line',
        page.getByRole('progressbar'),
        mockup.locator('[data-progress]'),
      ],
    ],
    ['position', 'top', 'height'],
  )
  expect(
    await readStyles(page.getByRole('progressbar').locator('> *'), [
      'background-color',
    ]),
  ).toEqual(
    await readStyles(mockup.locator('[data-progress]'), ['background-color']),
  )
})

test('the note’s ending computes the mockup’s type and boxes', async ({
  page,
}) => {
  const mockup = await openBoth(page)
  const article = page.getByRole('article')
  const ending = article.locator('.astryx-card', { hasText: 'Altre note' })
  const board = mockup.locator('article > div:last-child')
  await expectSameStyles(
    [
      [
        'ending title',
        ending.getByText('Tu come lo fai?'),
        board.locator('strong'),
      ],
      [
        'ending line',
        ending.getByText(/^Se lavori/),
        board.locator('span').first(),
      ],
      [
        'ending write',
        ending.getByRole('link').first(),
        board.locator('a').first(),
      ],
      [
        'ending more',
        ending.getByRole('link').last(),
        board.locator('a').last(),
      ],
    ],
    TYPE_PROPERTIES,
  )
  // The portrait is taller than the panel: its head must not be cut.
  await expectSameStyles(
    [['ending', ending, board]],
    ['background-color', 'border-radius', 'overflow'],
  )
  await expectSameStyles(
    [
      [
        'ending write box',
        ending.getByRole('link').first(),
        board.locator('a').first(),
      ],
      [
        'ending more box',
        ending.getByRole('link').last(),
        board.locator('a').last(),
      ],
    ],
    ['width', 'height'],
  )
})

test('Nota’s title enters with the mockup’s timing', async ({ page }) => {
  const mockup = await openBoth(page)
  await unfreezeMockup(mockup)
  await expectSameStyles(
    [['title', page.getByRole('article').locator('h1'), mockup.locator('h1')]],
    ['animation-duration', 'animation-delay', 'animation-timing-function'],
  )
})

test('the contents follow the reading, and take the reader to a section', async ({
  page,
}) => {
  await openNote(page)
  await expect(entry(page, 0)).toHaveAttribute('data-active', 'active')
  // A section counts once its heading is in the top third of the screen.
  const third = page.getByRole('heading', { name: /Regole perse/ })
  await third.evaluate((heading) => {
    window.scrollBy(0, heading.getBoundingClientRect().top - 250)
  })
  await expect(entry(page, 3)).toHaveAttribute('data-active', 'active')
  await expect(page.getByRole('progressbar')).not.toHaveAttribute(
    'aria-valuenow',
    '0',
  )

  await entry(page, 1).click()
  const landed = page.getByRole('heading', { name: /^1 · / })
  await expect
    .poll(async () => (await landed.boundingBox())?.y ?? Infinity)
    .toBeLessThan(200)
})

test('a reader who scrolls before the page hydrates keeps their place', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  // The scripts wait: the page is the server's until they run.
  const held: Route[] = []
  let isHolding = true
  await page.route('**/*.js', async (route) => {
    if (isHolding) held.push(route)
    else await route.continue()
  })
  await page.goto('/note/review-agenti', { waitUntil: 'commit' })
  const third = page.getByRole('heading', { name: /Regole perse/ })
  await third.evaluate((heading) => {
    window.scrollBy(0, heading.getBoundingClientRect().top - 250)
  })
  const scrolled = await page.evaluate(() => window.scrollY)
  isHolding = false
  await Promise.all(held.map((route) => route.continue()))

  // Hydrated: the contents follow the reading, from where the reader is.
  await expect(entry(page, 3)).toHaveAttribute('data-active', 'active')
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled)
})

test('at the foot of the page the last section is the one marked', async ({
  page,
}) => {
  await openNote(page)
  const last = page.locator('.astryx-outline-item').last()
  await expect(entry(page, 0)).toHaveAttribute('data-active', 'active')
  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
  })
  await expect(last).toHaveAttribute('data-active', 'active')
})

test('an entry and the way back answer the pointer and the keyboard', async ({
  page,
}) => {
  const mockup = await openBoth(page)
  const back = page.getByRole('link', { name: 'Tutte le note' })
  const drawnBack = mockup.locator('nav.toc > a').first()
  await back.hover()
  await drawnBack.hover()
  await expectSameStyles(
    [['hovered way back', back, drawnBack]],
    ['color', 'text-decoration-line'],
  )

  await page.mouse.move(0, 0)
  await back.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  expect((await readStyles(back, ['outline-style']))['outline-style']).not.toBe(
    'none',
  )
  await page.keyboard.press('Tab')
  await expect(entry(page, 0)).toBeFocused()
  expect(
    (await readStyles(entry(page, 0), ['outline-style']))['outline-style'],
  ).not.toBe('none')
})

for (const size of [VIEWPORT, { width: 1280, height: 720 }]) {
  test(`nothing overlaps on Nota at ${String(size.width)}×${String(size.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    await page.goto('/note/review-agenti')
    await waitForEntrances(page)
    await expectNoOverlap(page, [
      page.getByRole('banner'),
      page.getByRole('navigation', { name: 'In questa nota' }),
      page.getByRole('article'),
    ])
  })
}

test('under 1024px a note is one column, the way back above it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/note/review-agenti')
  await waitForEntrances(page)
  // The mobile board has no contents list.
  await expect(
    page.getByRole('navigation', { name: 'In questa nota' }),
  ).toBeHidden()
  await expectNoOverlap(page, [
    page.getByRole('banner'),
    page.getByRole('link', { name: 'Tutte le note' }),
    page.getByRole('article'),
  ])
})
