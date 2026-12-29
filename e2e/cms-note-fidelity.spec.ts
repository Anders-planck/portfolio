import AxeBuilder from '@axe-core/playwright'
import { type Browser, expect, type Page } from '@playwright/test'

import { CMS_MESSAGES } from '../src/shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../src/shared/i18n/cms-note-messages'
import { expectSameCheckboxes, toCheckboxMasks } from './checkboxes'
import {
  type StubbedMutation,
  stubConvexQueriesByArgs,
} from './cms-content-stub'
import { test } from './cms-test'
import { SHEET_LAUNCH_ARGS, toBoardWindow } from './fit-height'
import { relayoutSelects } from './relayout-selects'
import { waitForEntrances } from './stillness.fixture'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'
import type { MaskedArea } from './visual/pixel-diff'

test.use({ launchOptions: { args: SHEET_LAUNCH_ARGS } })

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
    wasReleased: written,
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

/** The narrow boards: a title that wraps in the list, an address on a phone. */
const NARROW_DATA: Record<string, typeof LIST_DATA> = {
  NoteStretta: {
    ...LIST_DATA,
    'notes:listNotes': ROWS.map((row, index) =>
      index === 4
        ? {
            ...row,
            title: `${row.title}: come resta coerente un codice scritto a più mani`,
          }
        : row,
    ),
  },
  TNoteStretta: {
    ...LIST_DATA,
    'notes:getEditableNote': (args) => {
      const draft = LIST_DATA['notes:getEditableNote'](args)
      return {
        ...draft,
        fields: {
          ...draft.fields,
          slug: 'cosa-cerco-quando-rivedo-il-codice-di-un-agente',
        },
      }
    },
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

/** The live note with an edit scheduled, as NotaProgrammata draws it. */
const SCHEDULED_EDITOR_DATA = {
  ...EDITOR_DATA,
  'notes:getEditableNote': {
    ...EDITOR_DATA['notes:getEditableNote'],
    publication: {
      ...PUBLISHED,
      scheduledEditAt: new Date(2027, 0, 2, 9, 0).getTime(),
    },
  },
}

async function blur(page: Page) {
  await page.evaluate(() => {
    ;(document.activeElement as HTMLElement | null)?.blur()
  })
}

async function openList(
  page: Page,
  board: string,
  state: number,
  mutations: Readonly<Record<string, StubbedMutation>> = {},
) {
  await stubConvexQueriesByArgs(
    page,
    NARROW_DATA[board] ?? LIST_DATA,
    mutations,
  )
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
    // The pointer is left over the clicked row, which the board shows at rest.
    await page.mouse.move(0, 0)
  }
}

const PANEL_BUTTONS = ['Impostazioni', 'Pubblica', 'Pubblica', 'Pubblica']

/** 2 is a scheduled note; 3 a cancel of its schedule that failed. */
async function openEditor(page: Page, board: string, state: number) {
  await stubConvexQueriesByArgs(
    page,
    state >= 2 ? SCHEDULED_EDITOR_DATA : EDITOR_DATA,
    state === 3 ? { 'notes:cancelSchedule': { fails: true } } : {},
  )
  await openForBoard(page, board, '/cms/note/note-0000')
  await page.getByLabel('Titolo', { exact: true }).waitFor()
  const button = PANEL_BUTTONS[state]
  if (button !== undefined) {
    await page.getByRole('button', { name: button, exact: true }).click()
    await page
      .getByText(state === 0 ? 'Verifica le affermazioni' : 'Nessun blocco')
      .waitFor()
    if (state === 3) {
      await page
        .getByRole('button', { name: 'Annulla la programmazione' })
        .click()
      await page.getByText('Annullamento non riuscito:').waitFor()
    }
    await blur(page)
  }
  // A whole page picture shrinks the window for an instant: the panel moves
  // under the content and back, taking the focus each time. The page must not
  // scroll to it, or the sticky menu and panel are drawn that much lower.
  await page.evaluate(() => {
    const focus = (element: HTMLElement) => {
      Reflect.apply(native, element, [{ preventScroll: true }])
    }
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const native = HTMLElement.prototype.focus
    HTMLElement.prototype.focus = function () {
      focus(this)
    }
  })
}

/** The assistant's words, which the boards still say of a selection. */
const writeAssistant = (mockup: Page) =>
  writeBoardTexts(mockup, [
    [
      'Riscrive, chiarisce, trova ripetizioni o verifica il testo selezionato.',
      CMS_NOTE_MESSAGES.editor.assistant.hint,
    ],
  ])

/**
 * The title and the warning count the board's sample header leaves out, and
 * the finding as the rules word it.
 */
async function writeNota(mockup: Page, state: number) {
  await writeBoardTexts(mockup, [
    ['Review agenti', TITLES[0] ?? ''],
    ['Salvato · 14:32', 'Salvato · 14:32 · 1 avviso'],
  ])
  if (state >= 1) {
    await writeBoardTexts(mockup, [
      ['Traduzione da rivedere', 'Manca la traduzione.'],
      ['Avviso · testo · inglese', 'Avviso · Testo · inglese'],
    ])
  }
  if (state === 0) {
    await writeAssistant(mockup)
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
  { board: 'NoteStretta', states: [0, 4] },
  { board: 'TNoteStretta', states: [0] },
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

const REMOVE_SCREENS = [
  { board: 'NoteElimina', note: 0 },
  { board: 'TNoteElimina', note: 1 },
]

/** 5 asks to delete the note; 6 is a delete that failed. */
for (const { board, note } of REMOVE_SCREENS) {
  for (const state of [5, 6]) {
    test(`the ${board} board, state ${String(state)}`, async ({
      ownerPage: page,
      browser,
    }) => {
      await openList(
        page,
        board,
        note,
        state === 6 ? { 'notes:deleteNote': { fails: true } } : {},
      )
      await page
        .getByRole('button', { name: `Elimina ${TITLES[note] ?? ''}` })
        .click()
      const confirm = page.getByRole('button', { name: 'Elimina la nota' })
      if (state === 6) {
        await confirm.click()
        await page.getByRole('dialog').getByRole('alert').waitFor()
      }
      await confirm.waitFor()
      await page.mouse.move(0, 0)
      await expectToOverlayCmsBoard({
        page,
        browser,
        board,
        label: `${board}-${String(state)}`,
        state: Object.fromEntries([
          ['i', state],
          ['j', note],
        ]),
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
  { board: 'NotaProgrammata', state: 2 },
  { board: 'TNotaProgrammata', state: 2 },
  { board: 'NotaProgrammata', state: 3 },
  { board: 'TNotaProgrammata', state: 3 },
]

/**
 * The editor against `board` at panel `state`: the board is cut to the page's
 * height first, so a taller screen is measured whole.
 */
async function expectEditorBoard({
  page,
  browser,
  board,
  state,
  label = board,
  toMasks = () => Promise.resolve([]),
  prepare,
}: {
  page: Page
  browser: Browser
  board: string
  state: number
  label?: string
  /** Read once the page has grown to its height. */
  toMasks?: () => Promise<MaskedArea[]>
  prepare: (mockup: Page) => Promise<void>
}) {
  const height = await toBoardWindow(page, { browser, board, state, prepare })
  await expectToOverlayCmsBoard({
    page,
    browser,
    board,
    label,
    state: Object.fromEntries([['i', state]]),
    masks: await toMasks(),
    prepare: async (mockup) => {
      const width = mockup.viewportSize()?.width ?? 0
      await mockup.setViewportSize({ width, height })
      await prepare(mockup)
    },
  })
}

for (const { board, state } of EDITOR_SCREENS) {
  test(`the ${board} board, state ${String(state)}`, async ({
    ownerPage: page,
    browser,
  }) => {
    await openEditor(page, board, state)
    const prepare = async (mockup: Page) => {
      await writeNota(mockup, state)
      await relayoutSelects(mockup)
      // The settings' ticked boxes: the theme's corners and tick are not the
      // browser's to the pixel, so they are masked and measured instead.
      if (board === 'TNotaD') {
        await expectSameCheckboxes(page, mockup)
      }
    }
    await expectEditorBoard({
      page,
      browser,
      board,
      state,
      label: `${board}-${String(state)}`,
      ...(board === 'TNotaD' && { toMasks: () => toCheckboxMasks(page) }),
      prepare,
    })
  })
}

/** What the checks say of NotaBloccata: no summary in Italian. */
const NO_SUMMARY = {
  rule: 'note-summary',
  severity: 'block',
  field: 'summary',
  locale: 'it',
  message: '',
  collection: 'note',
  key: 'note-0000',
}

const BLOCKED_EDITOR_DATA = {
  ...EDITOR_DATA,
  'notes:getEditableNote': {
    ...EDITOR_DATA['notes:getEditableNote'],
    content: { ...EDITOR_DATA['notes:getEditableNote'].content, summary: '' },
    findings: [NO_SUMMARY, ...EDITOR_DATA['notes:getEditableNote'].findings],
  },
}

for (const board of ['NotaBloccata', 'TNotaBloccata']) {
  test(`a note the checks stop says why beside its button, as ${board} draws it`, async ({
    ownerPage: page,
    browser,
  }) => {
    await stubConvexQueriesByArgs(page, BLOCKED_EDITOR_DATA, {
      'content:publish': {
        returns: { status: 'blocked', findings: [NO_SUMMARY] },
      },
    })
    await openForBoard(page, board, '/cms/note/note-0000')
    await page.getByLabel('Titolo', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Pubblica', exact: true }).click()
    await page.getByRole('button', { name: 'Pubblica ora' }).click()
    await page.getByText('1 blocco: manca la sintesi · italiano.').waitFor()
    await blur(page)
    await page.mouse.move(0, 0)
    // Already «Avviso · Testo · inglese»; the header counts as the app does.
    const prepare = async (mockup: Page) => {
      await writeBoardTexts(mockup, [
        ['Review agenti', TITLES[0] ?? ''],
        ['Salvato · 14:32', 'Salvato · 14:32 · 1 blocco · 1 avviso'],
        ['Traduzione da rivedere', 'Manca la traduzione.'],
      ])
      await relayoutSelects(mockup)
    }
    await expectEditorBoard({
      page,
      browser,
      board,
      state: 1,
      prepare,
    })
  })
}

/** What the other tab saved, as NotaConflitto writes it. */
const OTHER_TAB_SUMMARY = {
  field: 'summary',
  text: 'Cinque errori degli agenti e come li intercetto prima del merge.',
  changedAt: new Date(2026, 11, 22, 14, 35).getTime(),
}

/**
 * The note open at `board`'s size with its summary paused: the other tab
 * saved first (NotaConflitto). Returns the board's texts set to match.
 */
async function openSummaryConflict(page: Page, board: string) {
  await stubConvexQueriesByArgs(page, EDITOR_DATA, {
    'notes:saveDraft': {
      returns: {
        savedAt: SAVED_AT,
        revision: 2,
        conflicts: [OTHER_TAB_SUMMARY],
      },
    },
  })
  await openForBoard(page, board, '/cms/note/note-0000')
  // The owner's own summary is the one on screen, as the board has it.
  const summary = page.getByLabel('Sintesi', { exact: true })
  const text = await summary.inputValue()
  await summary.fill(`${text} `)
  await summary.fill(text)
  await page.getByRole('button', { name: 'Prendi l’altro' }).waitFor()
  return async (mockup: Page) => {
    await writeBoardTexts(mockup, [
      ['Review agenti', TITLES[0] ?? ''],
      [
        'In pausa: scegli quale sintesi tenere',
        'In pausa: scegli quale sintesi tenere · 1 avviso',
      ],
    ])
    await relayoutSelects(mockup)
  }
}

for (const board of ['NotaConflitto', 'TNotaConflitto']) {
  test(`a summary changed in another tab waits for a choice, as ${board} draws it`, async ({
    ownerPage: page,
    browser,
  }) => {
    const prepare = await openSummaryConflict(page, board)
    await blur(page)
    await page.mouse.move(0, 0)
    await expectEditorBoard({
      page,
      browser,
      board,
      state: -1,
      prepare,
    })
  })
}

test('«Esci» with a conflict open asks first, as NotaEsci draws it', async ({
  ownerPage: page,
  browser,
}) => {
  const prepare = await openSummaryConflict(page, 'NotaEsci')
  await page.getByRole('button', { name: 'Esci', exact: true }).click()
  await page.getByRole('dialog', { name: 'Uscire senza salvare?' }).waitFor()
  await page.mouse.move(0, 0)
  await expectEditorBoard({
    page,
    browser,
    board: 'NotaEsci',
    state: -1,
    prepare,
  })
})

test('«Esci» in the phone menu with a conflict open asks first, as TMenuEsci draws it', async ({
  ownerPage: page,
  browser,
}) => {
  await openSummaryConflict(page, 'TMenuEsci')
  await page.getByRole('button', { name: 'Apri il menu' }).click()
  await page.getByRole('button', { name: 'Esci', exact: true }).click()
  await page.getByRole('dialog', { name: 'Uscire senza salvare?' }).waitFor()
  await page.mouse.move(0, 700)
  // Reaching «Esci» scrolled the menu; the board draws it from the top.
  await page.evaluate(() => {
    for (const scrolled of document.querySelectorAll('dialog *')) {
      scrolled.scrollTop = 0
    }
  })

  await expectEditorBoard({
    page,
    browser,
    board: 'TMenuEsci',
    state: -1,
    // The board opens the menu on Panoramica; «Esci» asks only where a
    // draft is open, here the note. Its dialog sits in the menu's `.sheet`,
    // which dims a second time: one backdrop, as every other dialog.
    prepare: (mockup) =>
      mockup.evaluate(() => {
        const wrapper = document.querySelector('.dlg')?.parentElement
        wrapper?.style.setProperty('background', 'none')
        const items = [...document.querySelectorAll('a.it')]
        const current = items.find((item) =>
          item.textContent.startsWith('Panoramica'),
        )
        const note = items.find((item) => item.textContent.startsWith('Note'))
        current?.classList.remove('on')
        current?.removeAttribute('aria-current')
        note?.classList.add('on')
        note?.setAttribute('aria-current', 'page')
      }),
  })
})

for (const board of ['NotaOffline', 'TNotaOffline']) {
  test(`without the network the status says the text waits, as ${board} draws it`, async ({
    ownerPage: page,
    browser,
  }) => {
    await openNotaOffline(page, board)
    const prepare = async (mockup: Page) => {
      await writeNotaOffline(mockup)
      await relayoutSelects(mockup)
    }
    await expectEditorBoard({
      page,
      browser,
      board,
      state: -1,
      prepare,
    })
  })
}

for (const board of ['NotaPubblicaOffline', 'TNotaPubblicaOffline']) {
  test(`without the network the panel says why «Pubblica ora» is off, as ${board} draws it`, async ({
    ownerPage: page,
    browser,
  }) => {
    await openEditor(page, board, 1)
    await page.context().setOffline(true)
    await page
      .getByText('Senza rete non si pubblica: riprova quando torna.')
      .waitFor()
    const prepare = async (mockup: Page) => {
      await writeBoardTexts(mockup, [
        ['Review agenti', TITLES[0] ?? ''],
        [
          'Offline: salvo appena torna la rete',
          'Offline: salvo appena torna la rete · 1 avviso',
        ],
        ['Traduzione da rivedere', 'Manca la traduzione.'],
        ['Avviso · testo · inglese', 'Avviso · Testo · inglese'],
      ])
      await relayoutSelects(mockup)
    }
    await expectEditorBoard({ page, browser, board, state: 1, prepare })
  })
}

test('two blocks beside «Pubblica ora» fit the narrowest phone panel', async ({
  ownerPage: page,
}) => {
  const noTitle = { ...NO_SUMMARY, rule: 'note-title', field: 'title' }
  const note = BLOCKED_EDITOR_DATA['notes:getEditableNote']
  await stubConvexQueriesByArgs(
    page,
    {
      ...BLOCKED_EDITOR_DATA,
      'notes:getEditableNote': {
        ...note,
        content: { ...note.content, title: '' },
        findings: [noTitle, ...note.findings],
      },
    },
    {
      'content:publish': {
        returns: { status: 'blocked', findings: [noTitle, NO_SUMMARY] },
      },
    },
  )
  await openForBoard(page, 'TNotaBloccata', '/cms/note/note-0000')
  await page.setViewportSize({ width: 320, height: 844 })
  await page.getByRole('button', { name: 'Pubblica', exact: true }).click()
  await page.getByRole('button', { name: 'Pubblica ora' }).click()
  const notice = page.getByRole('alert').filter({ hasText: '2 blocchi:' })
  await expect(notice).toHaveText(
    'Pubblicazione bloccata dai controlli. 2 blocchi: manca il titolo · italiano. Manca la sintesi · italiano.',
  )
  await waitForEntrances(page)

  // Whole and inside the window: it wraps, nothing is cut or pushed out.
  const box = await notice.boundingBox()
  expect((box?.x ?? -1) >= 0).toBe(true)
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320)
  expect(
    await notice.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    ),
  ).toBeLessThanOrEqual(0)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

/** The editor of NotaOffline, offline, once its status says so. */
async function openNotaOffline(page: Page, board: string) {
  await openEditor(page, board, -1)
  await page.context().setOffline(true)
  await page.getByText('Offline: salvo appena torna la rete').waitFor()
}

/** The title and the warning count the offline board's header leaves out. */
async function writeNotaOffline(mockup: Page) {
  await writeBoardTexts(mockup, [
    ['Review agenti', TITLES[0] ?? ''],
    [
      'Offline: salvo appena torna la rete',
      'Offline: salvo appena torna la rete · 1 avviso',
    ],
  ])
}

/**
 * Spreads the status line until it wraps, in the screen as in the board: on
 * Linux the text is a little wider and wraps where the Mac's still fits.
 */
const wrapStatus = (on: Page) =>
  on.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>('*')) {
      const ownText = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent)
        .join('')
      if (ownText.startsWith('Offline: salvo appena torna la rete')) {
        element.style.letterSpacing = '6px'
      }
    }
  })

/** Where the fields start: the header's height, from the same top. */
const readFieldsTopPx = (on: Page) =>
  on
    .getByText('Titolo', { exact: true })
    .first()
    .evaluate((label) => label.getBoundingClientRect().top)

test('a status wrapped to two lines keeps the header as tall as NotaOffline draws it', async ({
  ownerPage: page,
  browser,
}) => {
  await openNotaOffline(page, 'NotaOffline')
  await wrapStatus(page)
  let boardFieldsTopPx = 0
  const prepare = async (mockup: Page) => {
    await writeNotaOffline(mockup)
    await wrapStatus(mockup)
    await relayoutSelects(mockup)
    boardFieldsTopPx = await readFieldsTopPx(mockup)
  }
  await expectEditorBoard({
    page,
    browser,
    board: 'NotaOffline',
    state: -1,
    prepare,
  })
  expect(await readFieldsTopPx(page)).toBeCloseTo(boardFieldsTopPx, 1)
})

test('a note title with no spaces wraps inside its row', async ({
  ownerPage: page,
}) => {
  const title = 'Precipitevolissimevolmente'.repeat(4)
  await stubConvexQueriesByArgs(page, {
    ...LIST_DATA,
    'notes:listNotes': ROWS.map((row, index) =>
      index === 4 ? { ...row, title } : row,
    ),
  })
  await openForBoard(page, 'NoteStretta', '/cms/note')
  const rows = page.getByRole('list', { name: 'Note' }).getByRole('listitem')
  // The open panel leaves the list its narrowest column.
  await rows.first().getByRole('button').click()
  await page.getByText('Bussola, Ordini da QR').waitFor()
  const shown = rows.nth(4).getByText(title)
  const [titleBox, rowBox] = await Promise.all(
    [shown, rows.nth(4)].map((part) => part.boundingBox()),
  )
  expect((titleBox?.x ?? 0) + (titleBox?.width ?? 0)).toBeLessThanOrEqual(
    (rowBox?.x ?? 0) + (rowBox?.width ?? 0),
  )
  await expect(rows.nth(4).getByText('Bozza')).toBeInViewport()
})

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

test('a release date spoilt after it was typed is not scheduled', async ({
  ownerPage: page,
}) => {
  const mutations: string[] = []
  page.on('websocket', (socket) => {
    socket.on('framesent', ({ payload }) => {
      if (String(payload).includes('"type":"Mutation"')) {
        mutations.push(String(payload))
      }
    })
  })
  await openEditor(page, 'NotaPubblica', 1)
  const field = page.getByLabel(CMS_NOTE_MESSAGES.editor.dateAndTime)

  // Month, day, year and time, as the keyboard fills the browser's field.
  await field.focus()
  await page.keyboard.type('12122099')
  await page.keyboard.press('Tab')
  await page.keyboard.type('1000a')
  await expect(field).toHaveValue(/^2099-/)
  // One part is deleted: the field no longer holds a time.
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Backspace')
  await expect(field).toHaveValue('')
  await page.getByRole('button', { name: 'Programma', exact: true }).click()

  await expect(
    page.getByText(CMS_MESSAGES.release.schedulePast).first(),
  ).toBeVisible()
  expect(mutations.filter((sent) => sent.includes('publish'))).toEqual([])
})
