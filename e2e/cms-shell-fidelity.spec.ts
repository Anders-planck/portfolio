import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { CMS_PUBLISHING_MESSAGES } from '../src/shared/i18n/cms-publishing-messages'
import { test } from './cms-test'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'
import { stubConvexQueries } from './visual/convex-stub'

/**
 * Panoramica and the shared shell against Main, TMain and TMenu. The data is
 * the boards' (answered on the wire, nothing seeded). What the screen says
 * differently is written into the board:
 * - a draft's second line has no field name: the backend's summary has none;
 * - a live problem is worded by the rule that found it, with the document and
 *   the field, under the words that say what happens next;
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

/** What the boards leave out and the screen keeps: what a live problem means. */
const addLiveExplanation = (mockup: Page) =>
  mockup
    .getByRole('heading', { name: 'Online, ma non rispetta più le regole' })
    .evaluate((heading, text) => {
      const note = document.createElement('p')
      note.className = 'sub'
      note.style.margin = '0'
      note.textContent = text
      heading.after(note)
    }, CMS_PUBLISHING_MESSAGES.publish.liveViolations.description)

const writePanoramica = async (mockup: Page) => {
  await addLiveExplanation(mockup)
  await writeBoardTexts(mockup, [
    ['Progetto · sottotitolo', 'Progetto'],
    ['Nota · inglese', 'Nota'],
    ['Tappa · nota', 'Tappa'],
    [
      'Progetto · manca il titolo',
      'Progetto · C’è un segnaposto tra parentesi quadre: scrivi il testo vero.',
    ],
    ['Traduzioni mancanti', 'Manca la traduzione.'],
    ['Expo Mutual TLS · tedesco', 'Expo Mutual TLS · titolo · DE'],
    [
      'Oggi alle 12:20 · nessuna programmata',
      '22 dic 2026, 12:20 · nessuna programmata',
    ],
    ['File di test di LECO: da ricontare', '1 scaduta'],
    ['Questo mese', 'Questo mese · 3 richieste'],
    ['0,42 € su 5,00 €', '0,42\u00a0USD su 5,00\u00a0USD'],
  ])
}

async function openPanoramica(page: Page, board: string) {
  await stubConvexQueries(page, BOARD_DATA)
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

test('the phone menu matches TMenu', async ({ ownerPage, browser }) => {
  await openPanoramica(ownerPage, 'TMenu')
  await ownerPage.getByRole('button', { name: 'Apri il menu' }).click()
  await ownerPage.getByRole('dialog').waitFor()
  // The pointer would otherwise rest on the close button and light it.
  await ownerPage.mouse.move(0, 700)

  await expectToOverlayCmsBoard({ page: ownerPage, browser, board: 'TMenu' })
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
