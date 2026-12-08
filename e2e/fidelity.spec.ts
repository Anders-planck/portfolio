import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import {
  LIVE_PARTS,
  maskBoxes,
  type Measure,
  measure,
  MOCKUP_PARTS,
  openMockup,
  savePng,
  settle,
  VIEWPORT,
} from './fidelity'
import { ALLOWED_DELTAS } from './fidelity-allowed'
import { compareCards } from './fidelity-compare'
import { diffImages } from './fidelity-diff'
import {
  LIVE_CARD_SELECTORS,
  MOCKUP_CARD_SELECTORS,
  readCard,
} from './fidelity-elements'

/**
 * Ticket 16 fidelity (the owner's rule: 100% pixel perfect). Each screen is
 * rendered from its mockup file and live in the same run at 1440x900
 * (docs/redesign/design) and compared card by card, three ways:
 *
 *  1. The ink diff of the card (its distance from its own background, so the
 *     palette of ticket 18 does not count) must not exceed the noise floor:
 *     what two renderings of the same mockup differ by. Nothing above it is
 *     tolerated, so this fails until the screens match.
 *  2. Every text of the mockup must be on the screen with the same size, line
 *     height, weight and colour role; every labelled control within 2px.
 *  3. Any difference in 2 must be in `fidelity-allowed.ts` with the ticket or
 *     resolution that makes it so; a new difference fails.
 *
 * The shell (sidebar, top bar) is #28's and the palette is ticket 18's. Masks
 * cover only what the owner's data fills.
 */

/** A pixel is off when a channel differs by more than this (of 255). */
const TOLERANCE = 24

interface Card {
  title: string
  /** Data-driven parts, hidden on both sides before comparing. */
  masks?: string[]
}

const SCREENS: { name: string; file: string; path: string; cards: Card[] }[] = [
  {
    name: 'tema',
    file: 'cms-tema.dc.html',
    path: '/cms/tema',
    cards: [
      { title: 'Scala del testo' },
      { title: 'Font' },
      // The projects and their colours are the owner's data.
      { title: 'Colori dei progetti', masks: ['h2 ~ *'] },
      { title: 'Forma e modalità' },
    ],
  },
  {
    name: 'animazioni',
    file: 'cms-animazioni.dc.html',
    path: '/cms/animazioni',
    cards: [
      { title: 'Manopole del tema (Astryx)' },
      { title: 'Ingressi' },
      { title: 'Cursore' },
      { title: 'Magnetico e inclinazione' },
    ],
  },
  {
    name: 'navigazione',
    file: 'cms-navigazione.dc.html',
    path: '/cms/navigazione',
    cards: [
      { title: 'Menu principale' },
      // Titles, descriptions and counters come from the owner's pages.
      { title: 'SEO per pagina', masks: ['tbody'] },
      { title: 'Lingue' },
      // The list of changed addresses is the owner's data.
      { title: 'Indirizzi cambiati', masks: ['h2 ~ *'] },
    ],
  },
]

type Screen = (typeof SCREENS)[number]

/** The values the mockup states as tokens, on every screen. */
function checkTokens(live: Measure, expected: Measure) {
  const { card, title, cardTitle } = live
  expect.soft(card['padding-top']).toBe(expected.card['padding-top'])
  expect.soft(card['padding-left']).toBe(expected.card['padding-left'])
  expect
    .soft(card['border-top-left-radius'])
    .toBe(expected.card['border-top-left-radius'])
  expect.soft(card['border-top-width']).toBe(expected.card['border-top-width'])
  expect.soft(live.gapBelow).toBe(expected.gapBelow)
  expect.soft(title['font-size']).toBe(expected.title['font-size'])
  expect.soft(title['line-height']).toBe(expected.title['line-height'])
  expect.soft(title['font-weight']).toBe(expected.title['font-weight'])
  expect.soft(cardTitle['font-size']).toBe(expected.cardTitle['font-size'])
  expect.soft(cardTitle['font-weight']).toBe(expected.cardTitle['font-weight'])
  expect.soft(live.rootToTitle).toBe(expected.rootToTitle)
  // The header's gaps are the screen's own spacing: zero difference.
  expect
    .soft(live.titleToCard, 'title to first card')
    .toBe(expected.titleToCard)
  expect.soft(live.cards, 'number of cards').toBe(expected.cards)
  if (live.splitRatio !== null) {
    // 1.6fr / 1fr, with the mockup's gap between the columns.
    expect.soft(live.splitRatio).toBeCloseTo(1.6, 1)
    expect.soft(live.gapBeside).toBe(expected.gapBeside ?? live.gapBeside)
  }
}

/** One card of the mockup and of the live screen, found by its title. */
function findCard(page: Page, selector: string, title: string) {
  return page.locator(selector).filter({
    has: page.getByRole('heading', { name: title, exact: true }),
  })
}

/**
 * The noise floor of a card: how far the mockup's own card is from a second
 * rendering of it, masks and all. Anything under it is not a difference.
 */
async function measureNoiseFloor(
  mockup: Page,
  second: Page,
  card: Card,
): Promise<number> {
  const first = findCard(mockup, MOCKUP_PARTS.card, card.title)
  const again = findCard(second, MOCKUP_PARTS.card, card.title)
  const masks = [
    ...(await maskBoxes(first, card.masks ?? [])),
    ...(await maskBoxes(again, card.masks ?? [])),
  ]
  const diff = await diffImages(mockup, {
    before: await first.screenshot(),
    after: await again.screenshot(),
    masks,
    tolerance: TOLERANCE,
  })
  return diff.inkRatio
}

interface Pages {
  mockup: Page
  live: Page
}

async function compareCard(
  { mockup, live }: Pages,
  screen: Screen,
  card: Card,
  floor: number,
) {
  const slug = card.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()
  const mockupCard = findCard(mockup, MOCKUP_PARTS.card, card.title)
  const liveCard = findCard(live, LIVE_PARTS.card, card.title)
  const masks = [
    ...(await maskBoxes(mockupCard, card.masks ?? [])),
    ...(await maskBoxes(liveCard, card.masks ?? [])),
  ]
  const diff = await diffImages(mockup, {
    before: await mockupCard.screenshot(),
    after: await liveCard.screenshot(),
    masks,
    tolerance: TOLERANCE,
  })
  savePng(`${screen.name}-${slug}-mockup-after.png`, diff.pairPng)
  savePng(`${screen.name}-${slug}-diff.png`, diff.diffPng)
  test.info().annotations.push({
    type: 'ink-diff',
    description: `${screen.name} / ${card.title}: ${diff.inkRatio.toFixed(4)} (noise floor ${floor.toFixed(4)})`,
  })
  expect
    .soft(diff.inkRatio, `${screen.name} / ${card.title}: ink diff`)
    .toBeLessThanOrEqual(floor)

  const deltas = compareCards(
    await readCard(mockup, MOCKUP_CARD_SELECTORS, card.title),
    await readCard(live, LIVE_CARD_SELECTORS, card.title),
  )
  for (const delta of deltas) {
    const key = `${screen.name}|${card.title}|${delta.id}`
    const citation = ALLOWED_DELTAS[key]
    test.info().annotations.push({
      type: citation === undefined ? 'new-delta' : 'allowed-delta',
      description: `${key}: ${delta.detail}${citation === undefined ? '' : ` [${citation}]`}`,
    })
    expect
      .soft(
        citation,
        `${screen.name} / ${card.title}: ${delta.detail} (add to fidelity-allowed.ts with its ticket or resolution, or fix it)`,
      )
      .toBeDefined()
  }
}

for (const screen of SCREENS) {
  test(`fidelity: ${screen.name}`, async ({ ownerPage, browser }) => {
    await ownerPage.setViewportSize(VIEWPORT)
    await ownerPage.goto(screen.path)
    await expect(
      ownerPage.getByRole('heading', { name: screen.cards[0]?.title ?? '' }),
    ).toBeVisible()
    await settle(ownerPage)
    const mockup = await openMockup(browser, screen.file)
    const second = await openMockup(browser, screen.file)

    checkTokens(
      await measure(ownerPage, LIVE_PARTS),
      await measure(mockup, MOCKUP_PARTS),
    )

    // The whole screen, mockup | after, for the review.
    const full = await diffImages(mockup, {
      before: await mockup.screenshot({ fullPage: true }),
      after: await ownerPage.screenshot({ fullPage: true }),
      masks: [],
      tolerance: TOLERANCE,
    })
    savePng(`${screen.name}-mockup-after.png`, full.pairPng)

    for (const card of screen.cards) {
      const floor = await measureNoiseFloor(mockup, second, card)
      await compareCard({ mockup, live: ownerPage }, screen, card, floor)
    }
  })

  // The mockup stacks its two columns under 900px and keeps them above.
  for (const width of [880, 960]) {
    test(`fidelity: ${screen.name} at ${String(width)}px`, async ({
      ownerPage,
      browser,
    }) => {
      const narrow = { width, height: 800 }
      await ownerPage.setViewportSize(narrow)
      await ownerPage.goto(screen.path)
      await expect(
        ownerPage.getByRole('heading', { name: screen.cards[0]?.title ?? '' }),
      ).toBeVisible()
      await settle(ownerPage)
      const mockup = await openMockup(browser, screen.file)
      await mockup.setViewportSize(narrow)
      await settle(mockup)

      const live = await measure(ownerPage, LIVE_PARTS)
      const expected = await measure(mockup, MOCKUP_PARTS)
      expect(live.splitRatio === null, 'two columns or one').toBe(
        expected.splitRatio === null,
      )
    })
  }
}
