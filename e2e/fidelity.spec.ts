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
import { diffImages } from './fidelity-diff'

/**
 * Ticket 16 fidelity: each screen is rendered from its mockup file and live in
 * the same run at 1440x900 (docs/redesign/design) and compared card by card.
 * The shell (sidebar, top bar) is not this ticket's (#28) and the palette is
 * ticket 18's, so a card is compared as ink (its distance from its own
 * background), not as colour. Masks cover only what the owner's data fills.
 */

/** A pixel is off when a channel differs by more than this (of 255). */
const TOLERANCE = 24

interface Card {
  title: string
  /** Largest share of ink pixels allowed to differ; today's measured delta plus a margin. */
  maxInkRatio: number
  /** Data-driven parts, hidden on both sides before comparing. */
  masks?: string[]
}

const SCREENS: { name: string; file: string; path: string; cards: Card[] }[] = [
  {
    name: 'tema',
    file: 'cms-tema.dc.html',
    path: '/cms/tema',
    cards: [
      { title: 'Scala del testo', maxInkRatio: 0.84 },
      { title: 'Font', maxInkRatio: 0.16 },
      // The projects and their colours are the owner's data.
      { title: 'Colori dei progetti', maxInkRatio: 0.61, masks: ['h2 ~ *'] },
      { title: 'Forma e modalità', maxInkRatio: 0.24 },
    ],
  },
  {
    name: 'animazioni',
    file: 'cms-animazioni.dc.html',
    path: '/cms/animazioni',
    cards: [
      { title: 'Manopole del tema (Astryx)', maxInkRatio: 0.69 },
      { title: 'Ingressi', maxInkRatio: 0.67 },
      { title: 'Cursore', maxInkRatio: 0.42 },
      { title: 'Magnetico e inclinazione', maxInkRatio: 0.29 },
    ],
  },
  {
    name: 'navigazione',
    file: 'cms-navigazione.dc.html',
    path: '/cms/navigazione',
    cards: [
      { title: 'Menu principale', maxInkRatio: 0.28 },
      // Titles, descriptions and counters come from the owner's pages.
      { title: 'SEO per pagina', maxInkRatio: 0.32, masks: ['tbody'] },
      { title: 'Lingue', maxInkRatio: 0.16 },
      // The list of changed addresses is the owner's data.
      { title: 'Indirizzi cambiati', maxInkRatio: 0.24, masks: ['h2 ~ *'] },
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
  expect.soft(title['font-weight']).toBe(expected.title['font-weight'])
  expect.soft(cardTitle['font-weight']).toBe(expected.cardTitle['font-weight'])
  expect.soft(live.rootToTitle).toBe(expected.rootToTitle)
  if (live.splitRatio !== null) {
    // 1.6fr / 1fr, with the mockup's gap between the columns.
    expect.soft(live.splitRatio).toBeCloseTo(1.6, 1)
    expect.soft(live.gapBeside).toBe(expected.gapBeside ?? live.gapBeside)
  }
}

/** What differs and is not a token check: recorded, then reported to the owner. */
function describeDeltas(name: string, live: Measure, expected: Measure) {
  const pair = (value: string | number, mockup: string | number | undefined) =>
    `${String(value)} (mockup ${String(mockup)})`
  return [
    `${name}: title ${pair(live.title['font-size'] ?? '', expected.title['font-size'])}, title line-height ${pair(live.title['line-height'] ?? '', expected.title['line-height'])}`,
    `card title ${pair(live.cardTitle['font-size'] ?? '', expected.cardTitle['font-size'])}`,
    `title to first card ${pair(live.titleToCard, expected.titleToCard)}`,
    `cards ${pair(live.cards, expected.cards)}`,
  ].join(', ')
}

/** One card of the mockup and of the live screen, found by its title. */
function findCard(page: Page, selector: string, title: string) {
  return page.locator(selector).filter({
    has: page.getByRole('heading', { name: title, exact: true }),
  })
}

async function compareCard(
  mockup: Page,
  live: Page,
  screen: Screen,
  card: Card,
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
    description: `${screen.name} / ${card.title}: ${diff.inkRatio.toFixed(4)} (max ${String(card.maxInkRatio)})`,
  })
  expect
    .soft(diff.inkRatio, `${card.title} ink diff`)
    .toBeLessThanOrEqual(card.maxInkRatio)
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

    const live = await measure(ownerPage, LIVE_PARTS)
    const expected = await measure(mockup, MOCKUP_PARTS)
    checkTokens(live, expected)
    test.info().annotations.push({
      type: 'delta',
      description: describeDeltas(screen.name, live, expected),
    })

    // The whole screen, mockup | after, for the review.
    const full = await diffImages(mockup, {
      before: await mockup.screenshot({ fullPage: true }),
      after: await ownerPage.screenshot({ fullPage: true }),
      masks: [],
      tolerance: TOLERANCE,
    })
    savePng(`${screen.name}-mockup-after.png`, full.pairPng)

    for (const card of screen.cards) {
      await compareCard(mockup, ownerPage, screen, card)
    }
  })
}
