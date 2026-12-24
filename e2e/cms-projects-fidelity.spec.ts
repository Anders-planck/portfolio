import { expect, type Page } from '@playwright/test'

import { stubConvexQueriesByArgs } from './cms-content-stub'
import { test } from './cms-test'
import { SHEET_LAUNCH_ARGS, toBoardWindow } from './fit-height'
import { relayoutSelects } from './relayout-selects'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'

test.use({ launchOptions: { args: SHEET_LAUNCH_ARGS } })

/**
 * Progetti against its boards. The data is the boards' own; each rewrite of a
 * board's text is a real feature the board does not show.
 */

const ALL = ['it', 'en', 'fr', 'de']

/** Title, kind, proof, colour, start, end, languages: one line a board row. */
const PROJECTS = [
  [
    'madisoft',
    'Madisoft',
    'work',
    '282 PR mergiati',
    'surface',
    [2026, 3],
    null,
    ALL,
  ],
  [
    'sdk',
    'SDK e-receipts',
    'open-source',
    '9.987 download/anno',
    'blue',
    [2025],
    [2026],
    ['it', 'en'],
  ],
  [
    'mtls',
    'Expo Mutual TLS',
    'open-source',
    '2.415 download/anno',
    'accent',
    [2025, 8],
    [2025, 10],
    ['it', 'en', 'fr'],
  ],
  [
    'qr',
    'Ordini da QR per una pizzeria',
    'client',
    '183 commit con Claude',
    'orange',
    [2026],
    null,
    ['it'],
  ],
  [
    'leco',
    'LECO',
    'personal',
    '1.072 commit miei',
    'yellow',
    [2026],
    null,
    ['it', 'en'],
  ],
  ['parseur', 'Parseur', 'prototype', '8 commit', 'teal', [2026], null, ['it']],
  ['wortschatz', 'Wortschatz', 'personal', '', 'purple', [2026], null, ['it']],
  [
    'bussola',
    'Bussola',
    'personal',
    '650 commit',
    'gray',
    [2026],
    null,
    ['it'],
  ],
  [
    'comanda',
    'Comanda',
    'personal',
    '33 commit',
    'surface',
    [2026],
    null,
    ['it'],
  ],
  ['nuovo', '', 'personal', '', 'surface', [2026], null, []],
] as const

const ROWS = PROJECTS.map(
  ([key, title, kind, proof, colorToken, start, end, locales], index) => ({
    key,
    title,
    order: index + 1,
    kind,
    stage: 'production',
    visibility: key === 'madisoft' ? 'reserved' : 'public',
    isHidden: false,
    colorToken,
    startedOn: { year: start[0], month: start[1] ?? null },
    endedOn: end === null ? null : { year: end[0], month: end[1] ?? null },
    proof: proof === '' ? [] : [{ kind: 'text', text: proof }],
    locales,
    publication:
      key === 'mtls' ? 'changed' : key === 'nuovo' ? 'draft' : 'published',
    revision: 1,
    blockCount: 0,
    warnCount: key === 'mtls' ? 1 : 0,
  }),
)

/** The two panels whose boards have a finding, by row. */
const FINDINGS: Record<
  number,
  { key: string; severity: string; locale: string; board: string }
> = {
  2: {
    key: 'mtls',
    severity: 'warn',
    locale: 'de',
    board: 'Un avviso: manca il tedesco',
  },
  9: {
    key: 'nuovo',
    severity: 'block',
    locale: 'it',
    board: 'Manca il titolo: non si può pubblicare',
  },
}

const PROJECTS_DATA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
  'projects:listProjects': ROWS,
  'content:getDraftFindings': (args: { key: string }) =>
    Object.values(FINDINGS).flatMap(({ key, severity, locale }) =>
      key === args.key
        ? [
            {
              rule: 'translation-coverage',
              severity,
              collection: 'project',
              key,
              locale,
            },
          ]
        : [],
    ),
}

/** The row's warning count, and the finding as the checks word it. */
async function writeProgetti(mockup: Page, state: number) {
  await writeBoardTexts(mockup, [
    // The untitled draft is new, so the publish carries it too.
    ['Pubblica le modifiche · 1', 'Pubblica le modifiche · 2'],
    [
      'Open source · 2.415 download/anno',
      'Open source · 1 avviso · 2.415 download/anno',
    ],
  ])
  // Every project can ask to be deleted, a live one is told why it cannot be:
  // the boards draw «Elimina» on the draft alone, in this place.
  await mockup.evaluate(() => {
    for (const editor of document.querySelectorAll('.dr .df > a.btn')) {
      if (!editor.previousElementSibling) {
        editor.insertAdjacentHTML(
          'beforebegin',
          '<button class="btn">Elimina</button>',
        )
      }
    }
  })
  // A slab says the year the project started, as the public page's does: the
  // board's SDK one (2025–2026) says when it ended.
  if (state === 1) {
    await mockup.evaluate(() => {
      const year = [...document.querySelectorAll('.dr .spl > span')].find(
        (span) => span.textContent === '2026',
      )
      if (year === undefined) {
        throw new Error('the board has no 2026 on its slab')
      }
      year.textContent = '2025'
    })
  }
  // The findings as the checks word them: the rule, and its language.
  const finding = FINDINGS[state]
  if (finding !== undefined) {
    await mockup.evaluate(
      ({ board, locale }) => {
        const row = [...document.querySelectorAll('.dr .row span')].find(
          (span) => span.textContent === board,
        )
        if (row) {
          row.innerHTML = `<b style="font-weight:600;display:block">Manca la traduzione.</b><span class="k">${locale}</span>`
        }
      },
      { board: finding.board, locale: finding.locale.toUpperCase() },
    )
  }
}

const PANELS = ROWS.map((_row, index) => index)
/**
 * `10` is the confirmation, opened from the untitled draft's panel; on the
 * *Pubblicato boards, from the published Expo Mutual TLS's (the board's `j`).
 */
const SCREENS = [
  { board: 'Progetti', states: [-1, ...PANELS] },
  { board: 'ProgettiElimina', states: [10] },
  { board: 'ProgettiEliminaPubblicato', states: [10] },
  { board: 'TProgetti', states: [-1] },
  { board: 'TProgettiD', states: PANELS },
  { board: 'TProgettiElimina', states: [10] },
  { board: 'TProgettiEliminaPubblicato', states: [10] },
]
const PUBLISHED_ROW = 2
const UNTITLED_ROW = 9

function toConfirmedRow(board: string) {
  return board.endsWith('Pubblicato') ? PUBLISHED_ROW : UNTITLED_ROW
}

async function openState(page: Page, board: string, state: number) {
  await stubConvexQueriesByArgs(page, PROJECTS_DATA)
  await openForBoard(page, board, '/cms/progetti')
  const rows = page.getByRole('list', { name: 'Progetti' }).getByRole('button')
  await rows.first().waitFor()
  if (state === -1) {
    return
  }
  await rows.nth(state === 10 ? toConfirmedRow(board) : state).click()
  await page.getByText('Visibile sul sito').waitFor()
  await page.getByRole('list', { name: 'Controlli' }).waitFor()
  if (state === 10) {
    await page.getByRole('button', { name: /^Elimina / }).click()
    await page.getByRole('dialog').waitFor()
  }
  // Opening focuses a button; the board shows none focused.
  await page.evaluate(() => {
    ;(document.activeElement as HTMLElement | null)?.blur()
  })
  // The row click may have scrolled the list behind the panel.
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })
  await page.mouse.move(0, 0)
}

for (const { board, states } of SCREENS) {
  for (const state of states) {
    test(`Progetti matches ${board}, state ${String(state)}`, async ({
      ownerPage,
      browser,
    }) => {
      await openState(ownerPage, board, state)

      const prepare = async (mockup: Page) => {
        await relayoutSelects(mockup)
        await writeProgetti(mockup, state)
        // The phone board veils its confirmation twice (sheet and dialog);
        // the screen keeps the one veil of the shared parts.
        await mockup.addStyleTag({
          content: '.sheet:has(> .dlg) { background: none }',
        })
      }
      const height = await toBoardWindow(ownerPage, {
        browser,
        board,
        state,
        prepare,
      })

      await expectToOverlayCmsBoard({
        page: ownerPage,
        browser,
        board,
        label: `${board}-${String(state)}`,
        // The board component calls its open panel `i`.
        state: Object.fromEntries([
          ['i', state],
          ['j', toConfirmedRow(board)],
        ]),
        prepare: async (mockup) => {
          const width = mockup.viewportSize()?.width ?? 0
          await mockup.setViewportSize({ width, height })
          await prepare(mockup)
        },
      })
    })
  }
}

test('the longest state overflows its column and stops short of the chevron', async ({
  ownerPage,
}) => {
  await openState(ownerPage, 'Progetti', -1)
  const row = ownerPage
    .getByRole('list', { name: 'Progetti' })
    .getByRole('listitem')
    .filter({ hasText: 'Progetto senza titolo' })

  const state = await row
    .getByText('Mai pubblicato', { exact: true })
    .boundingBox()
  const chevron = await row.locator('svg').last().boundingBox()

  expect(chevron?.x).toBeGreaterThan((state?.x ?? 0) + (state?.width ?? 0))
})

for (const width of [320, 1440]) {
  test(`a private project never published keeps its title readable at ${String(width)}px`, async ({
    ownerPage,
  }) => {
    await ownerPage.setViewportSize({ width, height: 900 })
    await stubConvexQueriesByArgs(ownerPage, {
      ...PROJECTS_DATA,
      'projects:listProjects': ROWS.map((entry) =>
        entry.key === 'nuovo' ? { ...entry, visibility: 'reserved' } : entry,
      ),
    })
    await ownerPage.goto('/cms/progetti')
    const row = ownerPage
      .getByRole('list', { name: 'Progetti' })
      .getByRole('listitem')
      .filter({ hasText: 'Progetto senza titolo' })

    const title = await row
      .getByText('Progetto senza titolo', { exact: true })
      .boundingBox()
    const state = await row
      .getByText('Mai pubblicato · Riservato', { exact: true })
      .boundingBox()
    const list = await ownerPage
      .getByRole('list', { name: 'Progetti' })
      .boundingBox()

    // Room for «Progetto» on one line.
    expect(title?.width).toBeGreaterThan(70)
    // Short of the chevron (30px) of a computer row.
    expect((state?.x ?? 0) + (state?.width ?? 0)).toBeLessThan(
      (list?.x ?? 0) + (list?.width ?? 0) - (width === 320 ? 0 : 30),
    )
  })
}
