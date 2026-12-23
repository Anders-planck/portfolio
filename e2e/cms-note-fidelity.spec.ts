import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { CMS_MESSAGES } from '../src/shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../src/shared/i18n/cms-note-messages'
import { stubConvexQueriesByArgs } from './cms-content-stub'
import { test } from './cms-test'
import { waitForEntrances } from './stillness.fixture'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'

/**
 * Note and Nota against their boards. The data is the boards' own; each
 * rewrite of a board's text is a real feature the board does not show.
 */

const TITLES = [
  'Cosa cerco quando rivedo il codice di un agente',
  'Ogni numero ha una fonte: una chat finanziaria che non inventa',
  'Merge tra worktree: quando due agenti si cancellano la logica',
  'mTLS in un’app Expo: Keychain, Keystore e un’API sola',
  'Regole nel lint, non nella memoria dell’agente',
]
const TOPICS = ['ai', 'ai', 'ai', 'mobile', 'architecture']
const PUBLISHED_AT = new Date(2026, 10, 24, 10, 0).getTime()
const SAVED_AT = new Date(2026, 11, 22, 14, 32).getTime()
const PUBLISHED = {
  kind: 'published',
  publishedAt: PUBLISHED_AT,
  scheduledEditAt: null,
}

const ROWS = TITLES.map((title, index) => ({
  key: `note-000${String(index)}`,
  title,
  topic: TOPICS[index],
  locales: index === 0 ? ['it', 'en'] : ['it'],
  publication: index === 0 ? PUBLISHED : { kind: 'draft' },
  readingMinutes: index === 0 ? 7 : null,
  updatedAt: PUBLISHED_AT,
}))

const toOutline = (labels: string[]) =>
  labels.map((label, index) => ({ id: `s${String(index)}`, label, level: 2 }))

const SECTIONS = [
  'Perché leggere il diff',
  'Errori di architettura',
  'Codice morto',
  'Regole perse',
  'Decisioni da solo',
]

const BODY = `Uso gli agenti ogni giorno. Quello che fanno funziona quasi sempre a schermo. Il problema è quello che non si vede.

## Errori di architettura

Quando non viene controllato, l’agente introduce errori di architettura: una modifica piccola che attraversa livelli che non dovrebbe toccare.

:::case{title="Bussola"}
Il testo del caso si scrive qui dentro.
:::`

function toDraft({
  written,
  topic,
  outline = SECTIONS,
  findings = [],
}: {
  written: boolean
  topic: string | undefined
  outline?: string[]
  findings?: unknown[]
}) {
  return {
    revision: 4,
    savedAt: SAVED_AT,
    fields: {
      slug: written ? 'review-agenti' : '',
      topic,
      linkedProjectKeys: written ? ['bussola', 'ordini'] : [],
    },
    content: {
      title: written ? TITLES[0] : '',
      summary: written
        ? 'Cinque errori tipici degli agenti, come li intercetto e perché nessuna review è perfetta.'
        : '',
      body: written ? BODY : '',
      seoSlug: '',
    },
    translatedLocales: ['it'],
    publication: written ? PUBLISHED : { kind: 'draft' },
    preview: {
      blocks: [],
      outline: written ? toOutline(outline) : [],
      wordCount: written ? 1180 : 0,
      readingMinutes: written ? 7 : 1,
    },
    findings,
  }
}

const SHARED = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
  'projects:listChoices': [
    { key: 'bussola', title: 'Bussola' },
    { key: 'ordini', title: 'Ordini da QR' },
    { key: 'leco', title: 'LECO' },
  ],
  'publishing:getPendingChanges': { documents: [], findings: [] },
  'ai:getStatus': { isConfigured: true, spentUsd: 0, budgetUsd: 5 },
  'ai:listSuggestions': [],
}

const LIST_DATA = {
  ...SHARED,
  'notes:listNotes': ROWS,
  'translations:getOverview': [
    {
      collection: 'note',
      key: 'note-0000',
      title: TITLES[0],
      cells: [
        {
          locale: 'en',
          tally: {
            total: 3,
            missing: 0,
            toReview: 3,
            stale: 0,
            reviewed: 0,
          },
        },
      ],
    },
  ],
  'notes:getEditableNote': (args: { key: string }) => {
    const index = ROWS.findIndex(({ key }) => key === args.key)
    return toDraft({
      written: index === 0,
      topic: TOPICS[index],
      outline: [
        ...SECTIONS,
        'Merge tra worktree',
        'Il metodo',
        'Nessuna review è perfetta',
      ],
    })
  },
}

const EDITOR_DATA = {
  ...SHARED,
  'notes:getEditableNote': toDraft({
    written: true,
    topic: 'ai',
    findings: [
      {
        rule: 'translation-coverage',
        severity: 'warn',
        field: 'body',
        locale: 'en',
        message: '',
        collection: 'note',
        key: 'note-0000',
      },
    ],
  }),
}

async function blur(page: Page) {
  await page.evaluate(() => {
    ;(document.activeElement as HTMLElement | null)?.blur()
  })
}

async function openList(page: Page, board: string, state: number) {
  await stubConvexQueriesByArgs(page, LIST_DATA)
  await openForBoard(page, board, '/cms/note')
  const rows = page.getByRole('list', { name: 'Note' }).getByRole('button')
  await rows.first().waitFor()
  if (state !== -1) {
    await rows.nth(state).click()
    await page
      .getByText(state === 0 ? 'da rivedere' : 'Ancora da scrivere')
      .waitFor()
    if (state === 0) {
      await page.getByText('Bussola, Ordini da QR').waitFor()
    }
    await blur(page)
  }
}

const PANEL_BUTTONS = ['Impostazioni', 'Pubblica']

async function openEditor(page: Page, board: string, state: number) {
  await stubConvexQueriesByArgs(page, EDITOR_DATA)
  await openForBoard(page, board, '/cms/note/note-0000')
  await page.getByLabel('Titolo', { exact: true }).waitFor()
  const button = PANEL_BUTTONS[state]
  if (button !== undefined) {
    await page.getByRole('button', { name: button, exact: true }).click()
    await page
      .getByText(state === 0 ? 'Verifica le affermazioni' : 'Nessun blocco')
      .waitFor()
    await blur(page)
  }
}

/** Help the editor gives under a field, which the boards leave out. */
const HELP = {
  Sintesi: CMS_MESSAGES.notes.editor.fields.summaryHelp,
  'Testo in Markdown': CMS_MESSAGES.notes.editor.fields.bodyHelp,
  'Indirizzo in questa lingua': CMS_MESSAGES.notes.editor.fields.seoSlugHelp,
}

/**
 * The title and the warning count the board's sample header leaves out, the
 * help under the fields, and the finding as the rules word it.
 */
async function writeNota(mockup: Page, state: number) {
  await writeBoardTexts(mockup, [
    ['Review agenti', TITLES[0] ?? ''],
    ['Salvato · 14:32', 'Salvato · 14:32 · 1 avviso'],
  ])
  if (state === 1) {
    await writeBoardTexts(mockup, [
      ['Traduzione da rivedere', 'Manca la traduzione.'],
      ['Avviso · testo · inglese', 'Avviso · Testo · EN'],
    ])
  }
  await mockup.evaluate((help) => {
    const addAfter = (element: Element | null | undefined, text: string) => {
      const small = document.createElement('small')
      small.textContent = text
      element?.append(small)
    }
    for (const field of document.querySelectorAll('label.f')) {
      const name = field.querySelector('span')?.textContent ?? ''
      const text = (help as Record<string, string | undefined>)[name]
      if (text !== undefined) {
        addAfter(field, text)
      }
    }
    addAfter(
      document.querySelector('.dr .f .list')?.parentElement,
      'Mostrata anche nelle pagine di questi progetti.',
    )
  }, HELP)
  if (state === 0) {
    await writeBoardTexts(mockup, [
      [
        '/note/review-agenti',
        CMS_NOTE_MESSAGES.editor.slugHelp('review-agenti'),
      ],
    ])
  }
}

const LIST_SCREENS = [
  { board: 'Note', states: [-1, 0, 1, 2, 3, 4] },
  { board: 'TNote', states: [-1] },
  { board: 'TNoteD', states: [0, 1, 2, 3, 4] },
]

for (const { board, states } of LIST_SCREENS) {
  for (const state of states) {
    test(`the ${board} board, state ${String(state)}`, async ({
      ownerPage: page,
      browser,
    }) => {
      await openList(page, board, state)
      await expectToOverlayCmsBoard({
        page,
        browser,
        board,
        label: `${board}-${String(state)}`,
        state: Object.fromEntries([['i', state]]),
      })
    })
  }
}

const EDITOR_SCREENS = [
  { board: 'Nota', state: -1 },
  { board: 'Nota', state: 0 },
  { board: 'NotaPubblica', state: 1 },
  { board: 'TNota', state: -1 },
  { board: 'TNotaD', state: 0 },
  { board: 'TNotaPubblica', state: 1 },
]

for (const { board, state } of EDITOR_SCREENS) {
  test(`the ${board} board, state ${String(state)}`, async ({
    ownerPage: page,
    browser,
  }) => {
    await openEditor(page, board, state)
    await expectToOverlayCmsBoard({
      page,
      browser,
      board,
      label: `${board}-${String(state)}`,
      state: Object.fromEntries([['i', state]]),
      prepare: (mockup) => writeNota(mockup, state),
    })
  })
}

/** Widths the screens are checked at, the two below 768px being phones. */
const WIDTHS = [320, 390, 768, 1024]

/** Every screen with what it opens: the list and its rows, the editor. */
const OPENED = [openList, openEditor].flatMap((open) =>
  [-1, 0, 1].map((state) => ({ open, state })),
)

for (const width of WIDTHS) {
  test(`Note and Nota fit ${String(width)}px, with no axe violations`, async ({
    ownerPage: page,
  }) => {
    test.setTimeout(90_000)
    for (const { open, state } of OPENED) {
      const board = width < 768 ? 'TNota' : 'Nota'
      await open(page, board, state)
      await page.setViewportSize({ width, height: 844 })
      await waitForEntrances(page)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
        `overflow, state ${String(state)}`,
      ).toBeLessThanOrEqual(0)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    }
  })
}
