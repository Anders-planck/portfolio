import { expect, test } from '@playwright/test'

import {
  openLavori,
  repaintSlabs,
  scrollGalleryTo,
  writeLavoriDifferences,
} from './visual/lavori-page'
import { openMockupFrame } from './visual/mockup-page'
import {
  expectToOverlayMockup,
  HEADER_MASK,
  LARGE_VIEWPORT,
  readHeaderMask,
  readPortraitMasks,
  VIEWPORT,
} from './visual/page-fidelity'

const STATES = [
  { name: 'start', progress: 0, filter: 'all', chip: undefined },
  { name: 'middle', progress: 0.5, filter: 'all', chip: undefined },
  { name: 'end', progress: 1, filter: 'all', chip: undefined },
  { name: 'work', progress: 0, filter: 'lavoro', chip: 'Lavoro' },
  { name: 'open-source', progress: 0, filter: 'oss', chip: 'Open source' },
  { name: 'personal', progress: 0, filter: 'mio', chip: 'Personali' },
  { name: 'dev', progress: 0, filter: 'dev', chip: 'In sviluppo' },
]

for (const state of STATES) {
  test(`Lavori (${state.name}) overlays its mockup`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize(VIEWPORT)
    await openLavori(page)
    if (state.chip !== undefined) {
      // Clicked from script: the pointer would leave its ring in the frame.
      await page
        .getByRole('radio', { name: state.chip })
        .evaluate((chip: HTMLElement) => {
          chip.click()
        })
    }
    await scrollGalleryTo(page, state.progress)
    await expectToOverlayMockup({
      page,
      browser,
      label: `lavori-${state.name}`,
      mockup: {
        name: 'Lavori',
        progress: state.progress,
        state: { filter: state.filter },
        prepare: writeLavoriDifferences,
      },
      masks: [HEADER_MASK, ...(await readPortraitMasks(page))],
    })
  })
}

// The gallery grows with the page, its texts in the centred frame (block 9).
test('Lavori on a large screen overlays LavoriGrande', async ({
  page,
  browser,
}) => {
  await page.setViewportSize(LARGE_VIEWPORT)
  await openLavori(page)
  await scrollGalleryTo(page, 0.25)
  await repaintSlabs(page)
  await expectToOverlayMockup({
    page,
    browser,
    label: 'lavori-grande',
    mockup: {
      name: 'LavoriGrande',
      progress: 0.25,
      state: { filter: 'all' },
      prepare: writeLavoriDifferences,
    },
    masks: [await readHeaderMask(page), ...(await readPortraitMasks(page))],
  })
})

test('Lavori says the mockup’s words, but for the listed differences', async ({
  page,
  context,
}) => {
  await page.setViewportSize(VIEWPORT)
  await openLavori(page)
  const mockup = await context.newPage()
  await openMockupFrame(mockup, 'Lavori', 0)
  await writeLavoriDifferences(mockup)
  const words = (texts: string[]) => texts.join('\n').split(/\n+/)
  const drawn = await mockup.locator('a.slab').evaluateAll((slabs) =>
    slabs.map((slab) =>
      Array.from(slab.querySelectorAll('span, strong'))
        .filter((element) => element.childElementCount === 0)
        .map((element) => element.textContent),
    ),
  )
  const live = await page
    .getByRole('main')
    .getByRole('listitem')
    .evaluateAll((slabs) =>
      slabs.map((slab) =>
        Array.from(slab.querySelectorAll('span'))
          .filter(
            (element) =>
              element.childElementCount === 0 &&
              !element.classList.contains('sr-only'),
          )
          .map((element) => element.textContent),
      ),
    )
  expect(live).toEqual(drawn)
  // Outside the slabs: title, count, filters.
  const headerWords = [
    'Lavori',
    '9 progetti · scorri per far passare le lastre, clicca per aprire',
    'Tutti',
    'Lavoro',
    'Open source',
    'Personali',
    'In sviluppo',
  ]
  const main = page.getByRole('main')
  const drawnHeader = await mockup
    .locator('h1, h1 ~ p, [role="group"] button')
    .allInnerTexts()
  expect(words(drawnHeader)).toEqual(headerWords)
  expect([
    await main.getByRole('heading', { level: 1 }).innerText(),
    await main.locator(':has(> h1) + p').innerText(),
    ...(await main.getByRole('radio').allInnerTexts()),
  ]).toEqual(headerWords)
})
