import { test } from '@playwright/test'

import { writeHomeMobileDifferences } from './visual/mobile-differences'
import {
  expectToOverlayBoard,
  openFromHeader,
  PHONE,
} from './visual/phone-board'

/**
 * Home and the open menu against mobile board HomeMobile. Both show the CV
 * button, so they run once `cms-media.spec.ts` has published a CV.
 */
test.use(PHONE)

test('home on a phone overlays its board', async ({ page, browser }) => {
  await page.goto('/')
  await expectToOverlayBoard({
    page,
    browser,
    label: 'home',
    board: 'HomeMobile',
    prepare: writeHomeMobileDifferences,
  })
})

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
