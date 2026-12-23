import type { Page } from '@playwright/test'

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
 * - a live problem is worded by the rule that found it, with the document;
 * - the date is the CMS's format, the costs are in dollars, the month's
 *   requests stay (they are on screen today), and the sources say why.
 */

const RELEASED_AT = Date.UTC(2026, 11, 22, 11, 20)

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
      spentUsd: 0.4,
      pendingCount: 2,
      requestCount: 3,
    },
  },
}

const writePanoramica = (mockup: Page) =>
  writeBoardTexts(mockup, [
    ['Progetto · sottotitolo', 'Progetto'],
    ['Nota · inglese', 'Nota'],
    ['Tappa · nota', 'Tappa'],
    [
      'Progetto · manca il titolo',
      'Progetto · C’è un segnaposto tra parentesi quadre: scrivi il testo vero.',
    ],
    ['Traduzioni mancanti', 'Manca la traduzione.'],
    ['Expo Mutual TLS · tedesco', 'Progetto expo-mutual-tls · DE'],
    [
      'Oggi alle 12:20 · nessuna programmata',
      '22 dic 2026, 12:20 · nessuna programmata',
    ],
    [
      'File di test di LECO: da ricontare',
      '0 in errore · 1 scadute · 0 senza lettura',
    ],
    ['Questo mese', 'Questo mese · 3 richieste'],
    ['0,42 € su 5,00 €', '0,40\u00a0USD su 5,00\u00a0USD'],
  ])

async function openPanoramica(page: Page, board: string) {
  await stubConvexQueries(page, BOARD_DATA)
  await openForBoard(page, board, '/cms')
  await page.getByRole('heading', { level: 1, name: 'Panoramica' }).waitFor()
  await page.getByText('Ultima pubblicazione').waitFor()
}

for (const board of ['Main', 'TMain']) {
  test(`Panoramica matches ${board}`, async ({ ownerPage, browser }) => {
    await openPanoramica(ownerPage, board)
    // TEMPORARY diagnosis, removed once CI has printed it.
    const lines = (at: Page) =>
      at.evaluate(() => {
        const out: string[] = []
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const range = document.createRange()
          range.selectNodeContents(node)
          for (const r of range.getClientRects()) {
            const y = r.y + scrollY
            if (y > 760 && y < 1420 && (node.textContent ?? '').trim()) {
              out.push(`${Math.round(y * 10) / 10} x${Math.round(r.x * 10) / 10} w${Math.round(r.width * 10) / 10} ${(node.textContent ?? '').trim().slice(0, 24)}`)
            }
          }
        }
        return out.sort((a, b) => parseFloat(a) - parseFloat(b)).join(' | ')
      })
    if (board === 'TMain') {
      await ownerPage.evaluate(() => document.fonts.ready)
      console.log(`DIAG live ${await lines(ownerPage)}`)
    }

    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board,
      prepare: async (mockup: Page) => {
        await writePanoramica(mockup)
        if (board === 'TMain') {
          await mockup.evaluate(() => document.fonts.ready)
          console.log(`DIAG mock ${await lines(mockup)}`)
        }
      },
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
