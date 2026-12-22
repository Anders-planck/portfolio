import { expect } from '@playwright/test'

import { test } from './cms-test'
import {
  PROJECTS,
  removeUnwritten,
  rewriteMockupSource,
} from './project-mockup.fixture'
import { setTestReadings } from './test-readings'
import { expectToOverlayBoard, PHONE } from './visual/phone-board'

/**
 * The cover says the slab's own words, as Lavori does; where they differ from
 * the board's, a figure has no verified source (ADR 0004) or the content was
 * reworded after the board was drawn.
 */
const COVER_WORDS = [
  ["proof: '270 PR · copertura 95,6%'", "proof: '282 PR'"],
  ["line: 'Next 16 · cucina in tempo reale'", "line: 'Cucina in tempo reale'"],
  ["proof: '241 commit · 148 test'", "proof: ''"],
  ["proof: '1.072 commit · Sentry'", "proof: '1.203 commit · Sentry'"],
  ["proof: '4 giorni · live'", "proof: 'Online'"],
  ["proof: '167 commit · repo pubblico'", "proof: 'Repo pubblico'"],
  ["proof: '650 commit · 678 test'", "proof: ''"],
  ["proof: '300+ schermate'", "proof: ''"],
] as const

function rewriteBoard(source: string): string {
  return COVER_WORDS.reduce((board, [drawn, written]) => {
    expect(board).toContain(drawn)
    return board.replace(drawn, written)
  }, rewriteMockupSource(source))
}

/** A project page on the boards' phone, whole, against ProgettoMobile. */
test.use(PHONE)

test.beforeAll(({ testSignInSecret }) => {
  setTestReadings(testSignInSecret, true)
})

for (const { slug } of PROJECTS) {
  test(`${slug} on a phone overlays its mockup`, async ({ page, browser }) => {
    await page.goto(`/lavori/${slug}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectToOverlayBoard({
      page,
      browser,
      label: `${slug}-phone`,
      board: 'ProgettoMobile',
      props: { slug },
      rewrite: rewriteBoard,
      prepare: removeUnwritten,
    })
  })
}
