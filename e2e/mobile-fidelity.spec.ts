import { type Page, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { writeLavoriDifferences } from './visual/lavori-page'
import {
  writeNotaMobileDifferences,
  writeNoteMobileDifferences,
  writePercorsoMobileDifferences,
} from './visual/mobile-differences'
import {
  expectToOverlayBoard,
  openFromHeader,
  PHONE,
} from './visual/phone-board'

/**
 * The public pages against the mobile boards
 * (`docs/redesign/design/*Mobile.dc.html`) at 390px, full length. Home and
 * the menu, which show the CV, are in `mobile-cv-fidelity.spec.ts`.
 */
test.use(PHONE)

test.beforeAll(publishSeedNote)

const PAGES = [
  {
    name: 'lavori',
    path: '/lavori',
    board: 'LavoriMobile',
    prepare: writeLavoriDifferences,
  },
  {
    name: 'percorso',
    path: '/percorso',
    board: 'PercorsoMobile',
    prepare: writePercorsoMobileDifferences,
  },
  {
    name: 'note',
    path: '/note',
    board: 'NoteMobile',
    prepare: writeNoteMobileDifferences,
  },
  {
    name: 'nota',
    path: '/note/review-agenti',
    board: 'NotaMobile',
    prepare: writeNotaMobileDifferences,
  },
  { name: 'not-found', path: '/niente', board: 'NotFoundMobile' },
]

/** The board's portrait is a component its frame does not draw. */
function hidePortrait(page: Page) {
  return page.addStyleTag({
    content: '[data-ritratto] { visibility: hidden !important }',
  })
}

for (const { name, path, board, prepare } of PAGES) {
  test(`${name} on a phone overlays its board`, async ({ page, browser }) => {
    await page.goto(path)
    await hidePortrait(page)
    await expectToOverlayBoard({ page, browser, label: name, board, prepare })
  })
}

test('the open language menu on a phone overlays its board', async ({
  page,
  browser,
}) => {
  await page.goto('/niente')
  await openFromHeader(page, 'Lingua: IT')
  // Not drawn at all: it takes no room on the 404, and even hidden its
  // layers would shade the edge of the piece under it.
  await page.addStyleTag({
    content: '[data-ritratto] { display: none !important }',
  })
  await expectToOverlayBoard({
    page,
    browser,
    label: 'language',
    board: 'NotFoundMobile',
    props: { languages: true },
    isFirstScreen: true,
  })
})
