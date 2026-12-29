import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { test } from './cms-test'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'
import { stubConvexQueries } from './visual/convex-stub'

/**
 * Panoramica and the shared shell against Main, TMain, MainAvvisi, TMainAvvisi
 * and TMenu. The data is the boards' (answered on the wire, nothing seeded).
 * What the screen says differently is written into the board:
 * - a draft's second line has no field name: the backend's summary has none;
 * - the date is the CMS's format, the costs are in dollars, the month's
 *   requests stay (they are on screen today), and the sources say why.
 */

// Local time: the screen shows 12:20 whatever the machine's zone (CI is UTC).
const RELEASED_AT = new Date(2026, 11, 22, 12, 20).getTime()

const draft = (
  collection: string,
  title: string,
  state: { isNew?: boolean; blockingRule?: string } = {},
) => ({
  collection,
  key: title,
  title,
  isNew: state.isNew ?? false,
  blockingRule: state.blockingRule ?? null,
})

const BOARD_DATA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
  'overview:getOverview': {
    lastRelease: {
      kind: 'release',
      releaseId: 'r1',
      at: RELEASED_AT,
      note: 'Pagine progetto nuove, numeri aggiornati',
      isRollback: false,
    },
    scheduled: { count: 0, nextAt: null },
    failedSchedules: [],
    drafts: {
      total: 4,
      newCount: 2,
      listed: [
        draft('project', 'Expo Mutual TLS'),
        draft('note', 'Review agenti', { isNew: true }),
        draft('milestone', 'Triennale e magistrale'),
        draft('project', 'Progetto senza titolo', {
          isNew: true,
          blockingRule: 'placeholder',
        }),
      ],
    },
    draftChecks: { blockCount: 1, warnCount: 1 },
    liveViolations: [
      {
        collection: 'project',
        key: 'expo-mutual-tls',
        title: 'Expo Mutual TLS',
        field: 'title',
        locale: 'de',
        rule: 'translation-coverage',
        severity: 'warn',
        sourceLabel: null,
      },
    ],
    sources: {
      total: 11,
      failingCount: 0,
      expiredCount: 1,
      awaitingCount: 0,
    },
    ai: {
      isConfigured: true,
      budgetUsd: 5,
      spentUsd: 0.42,
      pendingCount: 2,
      requestCount: 3,
    },
  },
}

const writePanoramica = async (mockup: Page) => {
  await writeBoardTexts(mockup, [
    ['Progetto · sottotitolo', 'Progetto'],
    ['Nota · inglese', 'Nota'],
    ['Tappa · nota', 'Tappa'],
    [
      'Progetto · manca il titolo',
      'Progetto · C’è un segnaposto tra parentesi quadre: scrivi il testo vero.',
    ],
    [
      'Oggi alle 12:20 · nessuna programmata',
      '22 dic 2026, 12:20 · nessuna programmata',
    ],
    ['File di test di LECO: da ricontare', '1 scaduta'],
    ['Questo mese', 'Questo mese · 3 richieste'],
    ['0,42 € su 5,00 €', '0,42\u00a0USD su 5,00\u00a0USD'],
  ])
}

/** MainAvvisi: a scheduled note the checks stopped, a figure with no value. */
const NOTICES_DATA = {
  ...BOARD_DATA,
  'overview:getOverview': {
    ...BOARD_DATA['overview:getOverview'],
    failedSchedules: [
      {
        releaseId: 'r0',
        at: new Date(2026, 11, 22, 9, 0).getTime(),
        failure: 'rules',
        documents: [
          { collection: 'note', key: 'review-agenti', title: 'Review agenti' },
        ],
      },
    ],
    liveViolations: [
      ...BOARD_DATA['overview:getOverview'].liveViolations,
      {
        collection: 'project',
        key: 'leco',
        title: 'LECO',
        field: 'stats.0.value',
        locale: 'it',
        rule: 'metric-without-value',
        severity: 'block',
        metricKey: 'leco-users',
        sourceLabel: 'LECO · utenti attivi',
      },
    ],
  },
}

const writeNotices = async (mockup: Page) => {
  await writePanoramica(mockup)
  await writeBoardTexts(mockup, [
    [
      'Nota · programmata per oggi alle 09:00, bloccata dai controlli',
      'Nota · programmata per 22 dic 2026, 09:00, bloccata dai controlli',
    ],
  ])
}

async function openPanoramica(
  page: Page,
  board: string,
  data: Readonly<Record<string, unknown>> = BOARD_DATA,
) {
  await stubConvexQueries(page, data)
  await openForBoard(page, board, '/cms')
  await page.getByRole('heading', { level: 1, name: 'Panoramica' }).waitFor()
  await page.getByText('Ultima pubblicazione').waitFor()
}

for (const board of ['Main', 'TMain']) {
  test(`Panoramica matches ${board}`, async ({ ownerPage, browser }) => {
    await openPanoramica(ownerPage, board)

    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board,
      prepare: writePanoramica,
    })
  })
}

for (const board of ['MainAvvisi', 'TMainAvvisi']) {
  test(`Panoramica with its notices matches ${board}`, async ({
    ownerPage,
    browser,
  }) => {
    await openPanoramica(ownerPage, board, NOTICES_DATA)
    await ownerPage.getByText('Non è andata online').waitFor()

    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board,
      prepare: writeNotices,
    })
  })
}

test('«Apri Pubblica» leads to the failed release in Pubblica', async ({
  ownerPage,
}) => {
  await stubConvexQueries(ownerPage, NOTICES_DATA)
  await ownerPage.goto('/cms')
  await ownerPage.getByRole('link', { name: 'Apri Pubblica' }).click()

  await expect(ownerPage).toHaveURL(/\/cms\/pubblica#release-r0$/)
})

test('the phone menu matches TMenu', async ({ ownerPage, browser }) => {
  await openPanoramica(ownerPage, 'TMenu')
  await ownerPage.getByRole('button', { name: 'Apri il menu' }).click()
  await ownerPage.getByRole('dialog').waitFor()
  // The pointer would otherwise rest on the close button and light it.
  await ownerPage.mouse.move(0, 700)

  await expectToOverlayCmsBoard({ page: ownerPage, browser, board: 'TMenu' })
})

test('without the network the phone menu says why «Esci» is off, as TMenuOffline draws it', async ({
  ownerPage,
  browser,
}) => {
  await openPanoramica(ownerPage, 'TMenuOffline')
  await ownerPage.context().setOffline(true)
  await ownerPage.getByRole('button', { name: 'Apri il menu' }).click()
  await ownerPage.getByRole('dialog').waitFor()
  await ownerPage.getByText('Senza rete non si esce.').waitFor()
  // The pointer would otherwise rest on the close button and light it.
  await ownerPage.mouse.move(0, 700)

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'TMenuOffline',
  })
})

for (const board of ['Stati', 'TStati']) {
  test(`the shared states match ${board}`, async ({ ownerPage, browser }) => {
    await stubConvexQueries(ownerPage, BOARD_DATA)
    await openForBoard(ownerPage, board, '/cms/stati')
    await ownerPage
      .getByRole('heading', { level: 1, name: 'Stati comuni' })
      .waitFor()
    // The drafts notice comes with the menu's counts, after the page.
    await ownerPage.getByText('modifiche in bozza').waitFor()

    await expectToOverlayCmsBoard({ page: ownerPage, browser, board })
  })
}

// No board covers 1024: the four tiles are narrow there.
test('at 1024 every big figure stays on one line', async ({ ownerPage }) => {
  await ownerPage.setViewportSize({ width: 1024, height: 900 })
  await stubConvexQueries(ownerPage, BOARD_DATA)
  await ownerPage.goto('/cms')

  for (const figure of ['1 blocco', '10 su 11']) {
    const lines = await ownerPage
      .getByText(figure, { exact: true })
      .evaluate((element) => {
        const range = document.createRange()
        range.selectNodeContents(element)
        return range.getClientRects().length
      })
    expect(lines, figure).toBe(1)
  }
})
