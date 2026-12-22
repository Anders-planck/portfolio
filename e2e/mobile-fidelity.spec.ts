import { expect, type Page, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { writeLavoriDifferences } from './visual/lavori-page'
import {
  writeHomeMobileDifferences,
  writeNotaMobileDifferences,
  writeNoteMobileDifferences,
  writePercorsoMobileDifferences,
} from './visual/mobile-differences'
import { expectToOverlayBoard, PHONE } from './visual/phone-board'

/**
 * The public pages against the mobile boards
 * (`docs/redesign/design/*Mobile.dc.html`) at 390px, full length.
 */
test.use(PHONE)

test.beforeAll(publishSeedNote)

const PAGES = [
  {
    name: 'home',
    path: '/',
    board: 'HomeMobile',
    prepare: writeHomeMobileDifferences,
  },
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

/** Opens a header menu by touch, once the page has hydrated. */
async function openFromHeader(page: Page, name: string) {
  const trigger = page.getByRole('banner').getByRole('button', { name })
  await expect(async () => {
    await trigger.click({ timeout: 500 })
    await expect(page.getByRole('menu')).toBeVisible({ timeout: 500 })
  }).toPass()
}

for (const { name, path, board, prepare } of PAGES) {
  test(`${name} on a phone overlays its board`, async ({ page, browser }) => {
    await page.goto(path)
    await expectToOverlayBoard({ page, browser, label: name, board, prepare })
  })
}

test('the open menu on a phone overlays its board', async ({
  page,
  browser,
}) => {
  await page.goto('/')
  await openFromHeader(page, 'Apri il menu')
  await expectToOverlayBoard({
    page,
    browser,
    label: 'menu',
    board: 'HomeMobile',
    props: { menu: true },
    prepare: writeHomeMobileDifferences,
    isFirstScreen: true,
  })
})

test('the open language menu on a phone overlays its board', async ({
  page,
  browser,
}) => {
  await page.goto('/niente')
  await openFromHeader(page, 'Lingua: IT')
  await expectToOverlayBoard({
    page,
    browser,
    label: 'language',
    board: 'NotFoundMobile',
    props: { languages: true },
    isFirstScreen: true,
  })
})
