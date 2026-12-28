import type { Page } from '@playwright/test'

import {
  type StubbedMutation,
  stubConvexQueriesByArgs,
} from './cms-content-stub'
import { test } from './cms-test'
import { SHEET_LAUNCH_ARGS, toBoardWindow } from './fit-height'
import { relayoutSelects } from './relayout-selects'
import { BOARD_APPEARANCE_DRAFT } from './sito-boards'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'

test.use({ launchOptions: { args: SHEET_LAUNCH_ARGS } })

/**
 * The content screens of the CMS against their boards. The data is the
 * boards' (answered on the wire, nothing seeded). What a screen has and a
 * board does not is drawn into the board:
 * - Profilo keeps the publish checks, as one more row under Percorso.
 * Tema's scale is the boards' (base 16, ratio 1.25, Figtree): the Profile's
 * title lines are measured against it.
 */

// Local time: the screen shows 14:32 whatever the machine's zone (CI is UTC).
const SAVED_AT = new Date(2026, 11, 22, 14, 32).getTime()

interface Month {
  year: number
  month: number | null
}

const step = (
  key: string,
  title: string,
  [startedOn, endedOn]: [Month, Month | null],
) => ({ key, title, startedOn, endedOn, revision: 1 })

const STEPS = [
  step('madisoft', 'Software Engineer · Madisoft', [
    { year: 2026, month: 3 },
    null,
  ]),
  step('a-cube', 'Full Stack Developer · A-Cube', [
    { year: 2023, month: 1 },
    { year: 2026, month: 2 },
  ]),
  step('unife', 'Triennale e magistrale · Unife', [
    { year: 2020, month: null },
    { year: 2025, month: null },
  ]),
  step('fuori', 'Fuori orario: progetti miei', [
    { year: 2026, month: 4 },
    null,
  ]),
].map((entry, index) => ({ ...entry, faceNumber: index + 1, isLive: true }))

const STEP_COPY: Record<string, { short: string; note: string }> = {
  madisoft: { short: 'Madisoft', note: '' },
  'a-cube': { short: 'A-Cube', note: '' },
  unife: {
    short: 'Unife',
    note: 'I primi sei mesi in parallelo alla triennale.',
  },
  fuori: { short: 'Fuori orario', note: '' },
}

const PROFILE_DRAFT = {
  collection: 'profile',
  revision: 3,
  savedAt: SAVED_AT,
  fields: {
    name: 'Anders Planck',
    email: 'nome@esempio.it',
    links: [{ label: 'GitHub', href: 'https://github.com/Anders-planck' }],
    isAvailable: true,
    skills: {
      frontend: 'React, React Native, TypeScript, TanStack',
      backend: 'PHP/Symfony, Laravel, Node/Bun, FastAPI',
      infra: 'PostgreSQL, Docker, AWS, GCP, CI/CD',
    },
  },
  content: {
    statusLabel: 'Software Engineer @ Madisoft · Ferrara',
    availabilityLabel: 'Disponibile',
    titleLine1: 'Software',
    titleLine2: 'Engineer.',
    subtitle: 'Frontend e full-stack in TypeScript, quasi 4 anni.',
    contactLabel: 'Scrivimi',
    languages: 'Francese madrelingua, italiano, inglese',
    percorsoTitle: 'Da Ferrara, un passo alla volta.',
    percorsoLead: '',
    percorsoOpeningIndexLabel: '',
    percorsoClosingIndexLabel: '',
    stats: [
      { label: 'PR mergiati in Madisoft', value: '{{m:madisoft-pr}}' },
      { label: 'Download SDK', value: '{{m:sdk-downloads}}' },
      { label: 'File di test in LECO', value: '{{m:leco-test}}' },
    ],
  },
}

function toStepDraft({ key }: { key: string }) {
  const row = STEPS.find((entry) => entry.key === key) ?? STEPS[0]
  const copy = STEP_COPY[key]
  return {
    collection: 'milestone',
    revision: 1,
    savedAt: SAVED_AT,
    fields: {
      faceNumber: row?.faceNumber,
      startedOn: row?.startedOn,
      endedOn: row?.endedOn,
    },
    content: {
      title: row?.title,
      faceLabel: copy?.short,
      note: copy?.note,
      bullets: [],
      tags: [],
      indexLabel: '',
      percorsoTitle: '',
    },
  }
}

const toProfileData = (profile: typeof PROFILE_DRAFT) => ({
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
  'content:getEditableDraft': (args: { collection: string; key: string }) =>
    args.collection === 'profile'
      ? profile
      : args.collection === 'appearance'
        ? BOARD_APPEARANCE_DRAFT
        : toStepDraft(args),
  'content:getDraftFindings': [],
  'percorso:listMilestones': STEPS,
  'percorso:getEditorLimits': {
    year: { min: 1990, max: 2099 },
    bullets: 6,
    tags: 8,
    noteLength: 200,
    itemLength: 160,
    maxMilestones: 10,
    maxStats: 6,
  },
  'publishing:getPendingChanges': {
    documents: [{ collection: 'milestone', key: 'unife' }],
    findings: [],
  },
  'media:listMedia': { media: [] },
  'metrics:getSourcesOverview': {
    metrics: [
      { key: 'madisoft-pr', display: '282' },
      { key: 'sdk-downloads', display: '9.987' },
      { key: 'leco-test', display: '750+' },
    ],
  },
})

/**
 * The screen's own words where the board has others: the limits come from the
 * server, the note's count is the note's, and a label already in use stays.
 */
const PANEL_TEXTS: Record<number, [string, string][]> = {
  2: [['44 di 200 caratteri', '45 di 200 caratteri']],
  5: [
    [
      'Sceglie tra i PDF in Media.',
      'Il PDF a cui portano i pulsanti «CV» del sito, scelto tra i file in Media.',
    ],
  ],
  4: [
    [
      'Nome accessibile del pallino',
      'Nome accessibile del pallino «disponibile»',
    ],
  ],
}

const toStepTexts = (state: number): [string, string][] =>
  state >= 0 && state <= 3
    ? [
        [
          'Al massimo sei righe.',
          'Al massimo 6 righe, ciascuna di 160 caratteri.',
        ],
        [
          'Al massimo otto righe.',
          'Al massimo 8 righe, ciascuna di 160 caratteri.',
        ],
      ]
    : []

const writeProfilo = (state: number) => async (mockup: Page) => {
  // The board holds every panel; only the open one is in the page.
  await writeBoardTexts(mockup, [
    ...toStepTexts(state),
    ...(PANEL_TEXTS[state] ?? []),
  ])
}

async function openProfilo(
  page: Page,
  board: string,
  mutations: Readonly<Record<string, StubbedMutation>> = {},
  { profile = PROFILE_DRAFT, summary = 'Nessun avviso, nessun blocco' } = {},
) {
  await stubConvexQueriesByArgs(page, toProfileData(profile), mutations)
  await openForBoard(page, board, '/cms/profilo')
  await page.getByText(summary).waitFor()
  await page.getByText('Fuori orario: progetti miei').waitFor()
}

/** The board's panel states, by the row that opens each. */
const PANELS = [
  { state: 0, row: /Software Engineer · Madisoft/ },
  { state: 1, row: /Full Stack Developer/ },
  { state: 2, row: /Triennale e magistrale/ },
  { state: 3, row: /Fuori orario/ },
  { state: 4, row: /Hero della home/ },
  { state: 5, row: /Contatti e link/ },
  { state: 6, row: /Competenze e lingue/ },
  { state: 7, row: /Intestazione/ },
]

/** «Sviluppatrice.» does not fit the phone at 5xl with Tema's scale. */
const TOO_WIDE = {
  profile: {
    ...PROFILE_DRAFT,
    content: { ...PROFILE_DRAFT.content, titleLine2: 'Sviluppatrice.' },
  },
  summary: 'Nessun avviso, un blocco',
}

const SCREENS = [
  { board: 'Profilo', panels: [-1, 0, 1, 2, 3, 4, 6, 7] },
  { board: 'ProfiloTitoloLimite', panels: [4], draft: TOO_WIDE },
  { board: 'TProfiloTitoloLimite', panels: [4], draft: TOO_WIDE },
  { board: 'ProfiloContatti', panels: [5] },
  { board: 'TProfilo', panels: [-1] },
  { board: 'TProfiloD', panels: [0, 1, 2, 3, 4, 6, 7] },
  { board: 'TProfiloContatti', panels: [5] },
]

for (const { board, panels, draft } of SCREENS) {
  for (const state of panels) {
    test(`Profilo matches ${board}, state ${String(state)}`, async ({
      ownerPage,
      browser,
    }) => {
      await openProfilo(ownerPage, board, {}, draft)
      const panel = PANELS.find((entry) => entry.state === state)
      if (panel !== undefined) {
        await ownerPage.getByRole('button', { name: panel.row }).click()
        await ownerPage.getByRole('button', { name: 'Chiudi' }).waitFor()
        // The panel focuses its first button; the board shows none focused.
        await ownerPage.evaluate(() => {
          ;(document.activeElement as HTMLElement | null)?.blur()
        })
        await ownerPage.mouse.move(0, 0)
      }

      const prepare = async (mockup: Page) => {
        await relayoutSelects(mockup)
        await writeProfilo(state)(mockup)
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
        state: Object.fromEntries([['i', state]]),
        prepare: async (mockup) => {
          const width = mockup.viewportSize()?.width ?? 0
          await mockup.setViewportSize({ width, height })
          await prepare(mockup)
        },
      })
    })
  }
}

/** What the checks say of Madisoft in ProfiloBloccato: no short name. */
const NO_SHORT_NAME = {
  rule: 'milestone-name',
  severity: 'block',
  collection: 'milestone',
  key: 'madisoft',
  field: 'faceLabel',
  locale: 'it',
  message: 'A step needs its short name in Italian',
}

const BLOCKED_STEP_DATA = {
  ...toProfileData(PROFILE_DRAFT),
  'content:getEditableDraft': (args: { collection: string; key: string }) => {
    const draft = toProfileData(PROFILE_DRAFT)['content:getEditableDraft'](args)
    return args.key === 'madisoft'
      ? { ...draft, content: { ...draft.content, faceLabel: '' } }
      : draft
  },
  'content:getDraftFindings': (args: { key: string }) =>
    args.key === 'madisoft' ? [NO_SHORT_NAME] : [],
}

// ProfiloBloccato is left out: its Controlli row counts the step's block,
// and the Profile's checks cover the Profile alone.
for (const board of ['TProfiloBloccato']) {
  test(`a step the checks stop says why beside its button, as ${board} draws it`, async ({
    ownerPage,
    browser,
  }) => {
    await stubConvexQueriesByArgs(ownerPage, BLOCKED_STEP_DATA, {
      'content:publish': {
        returns: { status: 'blocked', findings: [NO_SHORT_NAME] },
      },
    })
    await openForBoard(ownerPage, board, '/cms/profilo')
    await ownerPage.getByText('Fuori orario: progetti miei').waitFor()
    await ownerPage
      .getByRole('button', { name: /Software Engineer · Madisoft/ })
      .click()
    await ownerPage.getByRole('button', { name: 'Pubblica la tappa' }).click()
    await ownerPage
      .getByText('1 blocco: manca il nome breve · italiano.')
      .waitFor()
    await ownerPage.evaluate(() => {
      ;(document.activeElement as HTMLElement | null)?.blur()
    })
    await ownerPage.mouse.move(0, 0)

    const prepare = async (mockup: Page) => {
      await relayoutSelects(mockup)
      await writeProfilo(0)(mockup)
    }
    const height = await toBoardWindow(ownerPage, {
      browser,
      board,
      state: 0,
      prepare,
    })
    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board,
      label: board,
      // eslint-disable-next-line id-length
      state: { i: 0 },
      prepare: async (mockup) => {
        const width = mockup.viewportSize()?.width ?? 0
        await mockup.setViewportSize({ width, height })
        await prepare(mockup)
      },
    })
  })
}

/**
 * The delete confirmation of each step (`j`), opened from its panel (8);
 * 9 is a delete that failed.
 */
const REMOVALS = [
  ...[0, 1, 2, 3].map((step) => ({ board: 'ProfiloElimina', step, state: 8 })),
  { board: 'TProfiloElimina', step: 0, state: 8 },
  { board: 'ProfiloElimina', step: 0, state: 9 },
  { board: 'TProfiloElimina', step: 0, state: 9 },
]

for (const { board, step, state } of REMOVALS) {
  test(`Profilo matches ${board}, step ${String(step)}, state ${String(state)}`, async ({
    ownerPage,
    browser,
  }) => {
    await openProfilo(
      ownerPage,
      board,
      state === 9 ? { 'percorso:deleteMilestone': { fails: true } } : {},
    )
    const panel = PANELS[step]
    if (panel === undefined) {
      throw new Error(`No panel for step ${String(step)}`)
    }
    await ownerPage.getByRole('button', { name: panel.row }).click()
    await ownerPage.getByRole('button', { name: /^Elimina la tappa / }).click()
    const confirm = ownerPage.getByRole('button', { name: 'Elimina la tappa' })
    if (state === 9) {
      await confirm.click()
      await ownerPage.getByRole('dialog').getByRole('alert').waitFor()
    }
    await confirm.waitFor()
    await ownerPage.mouse.move(0, 0)

    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board,
      label: `${board}-${String(state)}-${String(step)}`,
      state: Object.fromEntries([
        ['i', state],
        ['j', step],
      ]),
      prepare: async (mockup) => {
        await relayoutSelects(mockup)
        await writeProfilo(state)(mockup)
      },
    })
  })
}
