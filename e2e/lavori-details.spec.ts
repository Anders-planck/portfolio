import { expect, type Locator, type Page, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'
import { openLavori, scrollGalleryTo } from './visual/lavori-page'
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
const FILL = [
  ...TYPE,
  'background-color',
  'border-radius',
  'height',
  'padding-left',
  'padding-right',
]
const ENTRANCE = [
  'animation-duration',
  'animation-delay',
  'animation-timing-function',
]

/** The mockup at rest, beside the live page at the same size. */
async function openBoth(page: Page, progress = 0) {
  await page.setViewportSize(VIEWPORT)
  await openLavori(page)
  await scrollGalleryTo(page, progress)
  const mockup = await page.context().newPage()
  await mockup.setViewportSize(VIEWPORT)
  await openMockupFrame(mockup, 'Lavori', progress)
  return mockup
}

const slab = (page: Page, index: number) =>
  page.getByRole('main').getByRole('listitem').nth(index)
const chip = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true })

/** Every pair is compared in the same run. */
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

test('Lavori computes the mockup’s type, fills, radii and small marks', async ({
  page,
}) => {
  const mockup = await openBoth(page, 0.5)
  const main = page.getByRole('main')
  const centred = slab(page, 4).getByRole('link')
  const drawnCentred = mockup.locator('a.slab').nth(4)
  await expectSameStyles(
    [
      ['count', main.locator('h1 + *'), mockup.locator('h1 + p')],
      [
        'kind',
        centred.getByText('Progetto mio'),
        drawnCentred.getByText('Progetto mio'),
      ],
      [
        'slab title',
        centred.getByText('LECO', { exact: true }),
        drawnCentred.getByText('LECO', { exact: true }),
      ],
      [
        'place',
        main.getByText('05 / 09'),
        mockup.getByText('05 / 09', { exact: true }),
      ],
    ],
    TYPE,
  )
  await expectSameStyles(
    [['title', main.getByRole('heading', { level: 1 }), mockup.locator('h1')]],
    ['font-size', 'font-weight', 'line-height', 'letter-spacing', 'color'],
  )
  await expectSameStyles(
    [
      [
        'selected chip',
        chip(page, 'Tutti'),
        mockup.getByRole('button', { name: 'Tutti' }),
      ],
      [
        'other chip',
        chip(page, 'Lavoro'),
        mockup.getByRole('button', { name: 'Lavoro' }),
      ],
    ],
    FILL,
  )
  await expectSameStyles(
    [['filter group', main.getByRole('radiogroup'), mockup.getByRole('group')]],
    [
      'background-color',
      'border-radius',
      'padding-top',
      'padding-left',
      'column-gap',
    ],
  )
  // The mockup sizes its group by the content box, ours by the border box.
  expect(await main.getByRole('radiogroup').boundingBox()).toEqual(
    await mockup.getByRole('group').boundingBox(),
  )
  await expectSameStyles(
    [['slab', centred, drawnCentred]],
    [
      'background-color',
      'border-top-width',
      'border-top-color',
      'border-radius',
      'width',
      'height',
    ],
  )
  // The bar at the foot: its track and fill are too small for the pixel share.
  const track = main.locator('[aria-hidden="true"].w-64')
  const drawnTrack = mockup.locator('[style*="width: 16rem"]')
  await expectSameStyles(
    [['track', track, drawnTrack]],
    ['width', 'height', 'background-color', 'border-radius', 'overflow'],
  )
  await expectSameStyles(
    [['fill', track.locator('> *'), drawnTrack.locator('> *')]],
    ['width', 'height', 'background-color'],
  )
})

test('Lavori enters and moves with the mockup’s timings', async ({ page }) => {
  const mockup = await openBoth(page)
  await unfreezeMockup(mockup)
  const main = page.getByRole('main')
  const title = main.getByRole('heading', { level: 1 })
  await expectSameStyles(
    [
      [
        'title line',
        title.getByText('Lavori').last(),
        mockup.locator('.line > span'),
      ],
      ['count', main.locator('h1 + *'), mockup.locator('h1 + p')],
      ['filters', main.getByRole('radiogroup'), mockup.getByRole('group')],
    ],
    ENTRANCE,
  )
  await expectSameStyles(
    [['slab', slab(page, 0), mockup.locator('a.slab').first()]],
    [
      'transition-property',
      'transition-duration',
      'transition-timing-function',
    ],
  )
})

test('a hovered slab comes forward as the mockup’s, under the "Apri" ring', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await openLavori(page)
  const mockup = await page.context().newPage()
  await mockup.setViewportSize(VIEWPORT)
  await openMockupFrame(mockup, 'Lavori', 0, {
    state: { hover: 1, hk: 'slab' },
  })
  await slab(page, 1).hover()
  await expect(slab(page, 1)).toHaveAttribute('data-centred', 'true')
  const toPose = (element: Locator) =>
    readStyles(element, ['transform', 'filter', 'z-index'])
  const drawn = await toPose(mockup.locator('a.slab').nth(1))
  await expect.poll(() => toPose(slab(page, 1))).toEqual(drawn)
  await expect(page.locator('[data-cursor-ring]')).toHaveText('Apri')
  await expect(page.locator('[data-cursor-ring]')).toHaveCSS('width', '92px')
})

test('a focused slab rests at the middle, clear of its neighbours', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await openLavori(page)
  // The second slab's place is half a pixel off the scroll grid.
  await slab(page, 1).getByRole('link').focus()
  await expect(page.getByRole('main').getByText('02 / 09')).toBeVisible()
  await expect
    .poll(() => slab(page, 1).evaluate((element) => element.style.transform))
    .toContain('translateX(0rem)')
  await waitForEntrances(page)
  await expectNoOverlap(page, [slab(page, 0), slab(page, 1), slab(page, 2)])
})

test('a chip under the pointer or the keyboard is as the mockup’s', async ({
  page,
}) => {
  const mockup = await openBoth(page)
  const drawn = mockup.getByRole('button', { name: 'Personali' })
  const live = chip(page, 'Personali')
  const rest = await readStyles(live, ['background-color', 'color'])
  await live.hover()
  await waitForEntrances(page)
  await expect
    .poll(() => readStyles(live, ['background-color', 'color']))
    .toEqual(rest)
  const selected = chip(page, 'Tutti')
  const selectedRest = await readStyles(selected, ['background-color'])
  await selected.hover()
  await waitForEntrances(page)
  await expect
    .poll(() => readStyles(selected, ['background-color']))
    .toEqual(selectedRest)
  // Keyboard: the same ring as the mockup's chip.
  const OUTLINE = [
    'outline-style',
    'outline-width',
    'outline-color',
    'outline-offset',
  ]
  await drawn.focus()
  await page.mouse.move(0, 899)
  await chip(page, 'Tutti').focus()
  await page.keyboard.press('ArrowRight')
  const focused = page.getByRole('main').getByRole('radio', { checked: true })
  await expect(focused).toBeFocused()
  await expect
    .poll(() => readStyles(focused, OUTLINE))
    .toEqual(await readStyles(drawn, OUTLINE))
})

for (const viewport of [VIEWPORT, { width: 1280, height: 720 }]) {
  test(`Lavori has no overlaps at ${String(viewport.width)}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await openLavori(page)
    const main = page.getByRole('main')
    await expectNoOverlap(page, [
      page.getByRole('banner'),
      main.getByRole('heading', { level: 1 }),
      main.getByRole('radiogroup'),
      slab(page, 0).getByRole('link'),
      main.getByText('01 / 09').locator('..'),
      main.locator('[aria-hidden="true"].w-64'),
    ])
  })
}

// The mockup draws no narrow layout: below `lg` it is a plain list.
test('Lavori is a linear list under 1024px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/lavori')
  await waitForEntrances(page)
  const main = page.getByRole('main')
  await expect(slab(page, 0)).toHaveCSS('transform', 'none')
  await expectNoOverlap(page, [
    page.getByRole('banner'),
    main.getByRole('heading', { level: 1 }),
    main.getByRole('radiogroup'),
    slab(page, 0).getByRole('link'),
    slab(page, 1).getByRole('link'),
    slab(page, 2).getByRole('link'),
  ])
  // Each slab's words stay inside its own card.
  for (const index of [0, 1, 2]) {
    const card = await slab(page, index).getByRole('link').boundingBox()
    const words = await slab(page, index)
      .getByText(/^20\d\d$/)
      .boundingBox()
    expect(words?.y).toBeGreaterThan(card?.y ?? Infinity)
    expect(card?.height).toBeGreaterThan(120)
  }
  // Every filter is readable, none cut short.
  for (const name of ['Tutti', 'Lavoro', 'Open source', 'Personali']) {
    const cut = await chip(page, name).evaluate((element) =>
      Array.from(element.querySelectorAll('*')).some(
        (part) => part.scrollWidth > part.clientWidth,
      ),
    )
    expect(cut, name).toBe(false)
  }
})
