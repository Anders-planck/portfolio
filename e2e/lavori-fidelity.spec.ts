import { expect, test } from '@playwright/test'

import {
  LAVORI_DIFFERENCES,
  openLavori,
  scrollGalleryTo,
  writeLavoriDifferences,
} from './visual/lavori-page'
import { openMockupFrame } from './visual/mockup-page'
import { expectToOverlayMockup } from './visual/page-fidelity'

const VIEWPORT = { width: 1440, height: 900 }

/**
 * The header is the shared one, not this mockup's (resolution 1); its own
 * specs check it (site-shell, header).
 */
const HEADER_MASK = { left: 0, top: 0, width: 1440, height: 88 }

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
      masks: [HEADER_MASK],
    })
  })
}

test('Lavori says the mockup’s words, but for the listed differences', async ({
  page,
  context,
}) => {
  await page.setViewportSize(VIEWPORT)
  await openLavori(page)
  const mockup = await context.newPage()
  await openMockupFrame(mockup, 'Lavori', 0)
  const words = (texts: string[]) => texts.join('\n').split(/\n+/)
  const drawn = await mockup.locator('a.slab').evaluateAll((slabs) =>
    slabs.map((slab) => ({
      slug: slab.getAttribute('href')?.slice('p-'.length, -'.dc.html'.length),
      texts: Array.from(slab.querySelectorAll('span, strong'))
        .filter((element) => element.childElementCount === 0)
        .map((element) => element.textContent),
    })),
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
  expect(live).toEqual(
    drawn.map(({ slug = '', texts }) =>
      texts.map((text) => LAVORI_DIFFERENCES[slug]?.[text] ?? text),
    ),
  )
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
    await main.locator('h1 + *').innerText(),
    ...(await main.getByRole('radio').allInnerTexts()),
  ]).toEqual(headerWords)
})
