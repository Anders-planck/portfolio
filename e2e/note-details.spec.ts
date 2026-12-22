import { execFileSync } from 'node:child_process'

import { expect, type Locator, type Page, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'
import { openMockupFrame, unfreezeMockup } from './visual/mockup-page'
import { expectNoOverlap, readStyles } from './visual/page-checks'

const VIEWPORT = { width: 1440, height: 900 }

const TYPE = [
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'color',
  'font-family',
]
const ENTRANCE = [
  'animation-duration',
  'animation-delay',
  'animation-timing-function',
]

test.beforeAll(() => {
  execFileSync('bunx', ['convex', 'run', 'seed:publishSeedNote'], {
    stdio: 'pipe',
  })
})

/** The live page and the mockup at the same size, both at rest. */
async function openBoth(page: Page) {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/note')
  await waitForEntrances(page)
  const mockup = await page.context().newPage()
  await mockup.setViewportSize(VIEWPORT)
  await openMockupFrame(mockup, 'Note', 0)
  // The one line height the site has (resolution 11).
  await mockup.evaluate(() => {
    const root = document.querySelector<HTMLElement>('.has-cursor')
    if (root !== null) {
      root.style.lineHeight = '1.5'
    }
  })
  return mockup
}

async function expectSameStyles(
  pairs: [name: string, live: Locator, drawn: Locator][],
  properties: string[],
) {
  for (const [name, live, drawn] of pairs) {
    expect(await readStyles(live, properties), name).toEqual(
      await readStyles(drawn, properties),
    )
  }
}

const firstRow = (page: Page) =>
  page.getByRole('main').getByRole('listitem').first()

test('Note computes the mockup’s type, fills, rules and small marks', async ({
  page,
}) => {
  const mockup = await openBoth(page)
  const main = page.getByRole('main')
  const row = firstRow(page)
  const drawnRow = mockup.locator('ol > li').first()
  const title = 'Cosa cerco quando rivedo il codice di un agente'
  await expectSameStyles(
    [
      ['title', main.getByRole('heading', { level: 1 }), mockup.locator('h1')],
      ['intro', main.locator('h1 + *'), mockup.locator('h1 + p')],
      ['date', row.locator('> *').first(), drawnRow.locator('> *').first()],
      [
        'note title',
        row.getByText(title, { exact: true }),
        drawnRow.getByText(title, { exact: true }),
      ],
      [
        'summary',
        row.getByText(/^Cinque errori/),
        drawnRow.getByText(/^Cinque errori/),
      ],
      [
        'topic',
        row.getByText(/^AI · \d+ min$/),
        drawnRow.getByText('AI · 7 min'),
      ],
    ],
    TYPE,
  )
  await expectSameStyles(
    [['row', row, drawnRow]],
    [
      'padding-top',
      'padding-left',
      'column-gap',
      'grid-template-columns',
      'border-bottom-width',
      'border-bottom-color',
    ],
  )
  await expectSameStyles(
    [
      [
        'selected chip',
        main.getByRole('radio', { name: /^Tutte/ }),
        mockup.getByRole('button', { name: /^Tutte/ }),
      ],
      [
        'other chip',
        main.getByRole('radio', { name: /^AI/ }),
        mockup.getByRole('button', { name: /^AI/ }),
      ],
    ],
    [...TYPE, 'background-color', 'padding-left'],
  )
  // The mockup rounds only the chip it fills.
  await expectSameStyles(
    [
      [
        'selected chip',
        main.getByRole('radio', { name: /^Tutte/ }),
        mockup.getByRole('button', { name: /^Tutte/ }),
      ],
    ],
    ['border-radius'],
  )
  // The dot is too small for the pixel share.
  await expectSameStyles(
    [
      [
        'published dot',
        row.getByText('Pubblicata').locator('xpath=preceding-sibling::*[1]'),
        drawnRow.locator('> :last-child span span'),
      ],
    ],
    ['width', 'height', 'background-color', 'border-radius'],
  )
  await expect(row.getByRole('link')).toHaveAttribute('data-cursor', 'Leggi')
})

test('Note enters with the mockup’s timings', async ({ page }) => {
  const mockup = await openBoth(page)
  await unfreezeMockup(mockup)
  await expectSameStyles(
    [
      [
        'title',
        page.getByRole('main').getByRole('heading', { level: 1 }),
        mockup.locator('h1'),
      ],
    ],
    ENTRANCE,
  )
  // The rows: the mockup fades and lifts each with a transition, we play the
  // same two as keyframes.
  const drawn = await mockup
    .locator('ol > li')
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        durations: style.transitionDuration.split(', ').slice(0, 2),
        easings: style.transitionTimingFunction,
      }
    })
  const live = await firstRow(page).evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      durations: style.animationDuration.split(', '),
      easings: style.animationTimingFunction,
      delays: style.animationDelay,
    }
  })
  expect(live.durations).toEqual(drawn.durations)
  expect(drawn.easings).toContain(live.easings.split('), ')[0] ?? '')
  expect(live.delays).toBe('0s, 0s')
})

test('a row and a chip answer the pointer and the keyboard as drawn', async ({
  page,
}) => {
  const mockup = await openBoth(page)
  await unfreezeMockup(mockup)
  const row = firstRow(page)
  const drawnRow = mockup.locator('ol > li').first()
  await row.hover()
  await drawnRow.hover()
  await expect
    .poll(() => readStyles(row, ['background-color']))
    .toEqual(await readStyles(drawnRow, ['background-color']))

  const chip = page.getByRole('radio', { name: /^AI/ })
  const drawnChip = mockup.getByRole('button', { name: /^AI/ })
  await chip.hover()
  await drawnChip.hover()
  await expectSameStyles(
    [['hovered chip', chip, drawnChip]],
    ['background-color', 'color'],
  )

  await page.mouse.move(0, 0)
  await row.getByRole('link').focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  const focused = await readStyles(row.getByRole('link'), ['outline-style'])
  expect(focused['outline-style']).not.toBe('none')
})

for (const size of [VIEWPORT, { width: 1280, height: 720 }]) {
  test(`nothing overlaps on Note at ${String(size.width)}×${String(size.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    await page.goto('/note')
    await waitForEntrances(page)
    const main = page.getByRole('main')
    const row = firstRow(page)
    await expectNoOverlap(page, [
      page.getByRole('banner'),
      main.getByRole('heading', { level: 1 }),
      main.locator('h1 + *'),
      main.getByRole('radiogroup'),
      row.locator('> *').nth(0),
      row.locator('> *').nth(1),
      row.locator('> *').nth(2),
    ])
  })
}

test('under 1024px a note row stacks', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/note')
  await waitForEntrances(page)
  const cells = firstRow(page).locator('> *')
  await expectNoOverlap(page, [cells.nth(0), cells.nth(1), cells.nth(2)])
  const [date, link] = await Promise.all([
    cells.nth(0).boundingBox(),
    cells.nth(1).boundingBox(),
  ])
  expect(link?.x).toBe(date?.x)
})
