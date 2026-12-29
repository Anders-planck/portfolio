import AxeBuilder from '@axe-core/playwright'
import { type Browser, expect, type Page } from '@playwright/test'

import { stubConvexQueriesByArgs } from './cms-content-stub'
import { openProjectSection, settleAnimations } from './cms-editor'
import { test } from './cms-test'
import { SHEET_LAUNCH_ARGS, toBoardWindow } from './fit-height'
import { relayoutSelects } from './relayout-selects'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'

test.use({ launchOptions: { args: SHEET_LAUNCH_ARGS } })

/** The boards' example project, in the shapes the backend answers. */
const FIELDS = {
  key: 'mtls',
  order: 3,
  kind: 'open-source',
  stage: 'production',
  visibility: 'public',
  isHidden: false,
  colorToken: 'accent',
  tagColorToken: '',
  lastStepColorToken: 'blue',
  startedOn: { year: 2025, month: 8 },
  endedOn: { year: 2025, month: 10 },
  organization: 'A-Cube',
  links: {
    repo: 'https://github.com/…',
    npm: 'https://npmjs.com/package/…',
    live: '',
  },
  aiShare: { countMetricKey: 'agent-commits', totalMetricKey: 'my-commits' },
}

const step = (title: string, detail: string, isEmphasis = false) => ({
  title,
  detail,
  isEmphasis,
})

const CONTENT = {
  title: 'Expo Mutual TLS',
  subtitle:
    'Un modulo Expo che autentica l’app con un certificato client, con un’unica API TypeScript per iOS e Android.',
  whenText: '',
  line: 'Certificati client, iOS e Android',
  proof: '{{m:expo-downloads}} download/anno',
  stats: [
    { label: 'Download npm/anno', value: '{{m:expo-downloads}}' },
    { label: 'Commit miei', value: '{{m:expo-commits}}' },
  ],
  sourceText: 'npm e GitHub',
  problemTitle: 'Un certificato client, anche da React Native',
  problem:
    'L’SDK e-receipts doveva parlare con un server che chiede un certificato client. Non c’era un modulo Expo con la stessa API su iOS e Android.',
  architecture: [
    step('API TypeScript', 'un’unica interfaccia', true),
    step('Modulo Expo', 'ponte verso il nativo'),
    step('iOS', 'Keychain'),
    step('Android', 'Keystore'),
  ],
  architectureNote: '',
  aiDev: 'Nessuna: il modulo è scritto a mano.',
  aiProduct: 'Nessuna.',
  aiShareLabel: 'dei commit con un agente',
  limits: [
    'Serve una build nativa: non gira in Expo Go',
    'Rinnovo del certificato a carico dell’app',
    'Provato solo su dispositivi recenti',
  ],
  learned: '',
  seoTitle: '',
  seoDescription: '',
  seoSlug: 'expo-mutual-tls',
}

const metric = (key: string, label: string, display: string) => ({
  key,
  label,
  display,
})

const ROW = {
  key: 'mtls',
  title: CONTENT.title,
  order: 3,
  kind: 'open-source',
  stage: 'production',
  visibility: 'public',
  isHidden: false,
  colorToken: 'accent',
  startedOn: FIELDS.startedOn,
  endedOn: FIELDS.endedOn,
  proof: [],
  locales: ['it', 'en', 'fr'],
  publication: 'changed',
  revision: 1,
  blockCount: 0,
  warnCount: 1,
}

/** 14:32, as the boards' header says. */
const SAVED_AT = new Date(2026, 8, 27, 14, 32).getTime()

const PROPOSAL = {
  id: 'proposal',
  target: {
    kind: 'field',
    collection: 'project',
    key: 'mtls',
    field: 'problem',
    locale: 'it',
  },
  mode: 'shorten',
  status: 'ready',
  before: CONTENT.problem,
  after:
    'L’SDK e-receipts parla con un server che vuole un certificato client. Nessun modulo Expo offriva la stessa API su iOS e Android.',
  rationale: 'Stesse informazioni in meno parole. Nessun numero aggiunto.',
  model: 'claude-sonnet-5-5',
  estimatedCostUsd: 0.002,
  createdAt: SAVED_AT,
}

const DATA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
  'projects:listProjects': [ROW],
  'content:getEditableDraft': {
    collection: 'project',
    revision: 1,
    savedAt: SAVED_AT,
    fields: FIELDS,
    content: CONTENT,
  },
  'projects:listChecks': [
    {
      rule: 'translation-coverage',
      severity: 'warn',
      collection: 'project',
      key: 'mtls',
      field: 'title',
      locale: 'de',
      message: '',
    },
  ],
  'metrics:getSourcesOverview': {
    metrics: [
      metric('expo-downloads', 'Download npm/anno', '2.415'),
      metric('expo-commits', 'Commit miei', '31/31'),
      metric('agent-commits', 'Commit con un agente', '0'),
      metric('my-commits', 'Commit miei', '31'),
    ],
  },
  'rules:getRulesOverview': {
    reservedTermCount: 0,
    checks: [
      { kind: 'always-on', key: 'metric-numbers' },
      ...['project-ai-section', 'placeholder'].map((key) => ({
        kind: 'configurable',
        key,
        isEnabled: true,
        severity: 'block',
      })),
    ],
  },
  'publishing:getPendingChanges': {
    documents: [
      {
        collection: 'project',
        key: 'mtls',
        title: CONTENT.title,
        revision: 1,
        change: 'edited',
        changes: [{ field: 'subtitle', locale: 'it', before: 'a', after: 'b' }],
      },
    ],
    findings: [],
  },
  // What the page's rule makes of those two metrics.
  'projects:previewAiShare': { count: '0', total: '31', ratio: 0 },
  'ai:getStatus': {
    isConfigured: true,
    budgetUsd: 10,
    spentUsd: 0,
    pendingCount: 0,
    requestCount: 0,
  },
  /** The proposal the Problema board shows, ready to be decided. */
  'ai:listSuggestions': (args: { target: { field: string } }) =>
    args.target.field === 'problem' ? [PROPOSAL] : [],
}

/** The boards' panels, by their state. */
const PANELS = [
  'Scheda',
  'Numeri',
  'Problema',
  'Architettura',
  'AI',
  'Limiti e lezioni',
  'Lastra 3D',
  'SEO',
  'Controlli',
]

/**
 * The sketch wears the public page's colours: an accent project has its third
 * face teal, the boards' example draws it blue.
 */
async function writePreview(mockup: Page) {
  await mockup.evaluate(() => {
    for (const face of document.querySelectorAll<HTMLElement>(
      '[role="img"] div[style*="backface-visibility"]',
    )) {
      if (face.style.background === 'rgb(185, 215, 255)') {
        face.style.background = '#a9e2d6'
        face.style.color = '#083943'
      }
    }
  })
}

/** What the screen says differently from the board, state by state. */
async function writeProgetto(mockup: Page, state: number) {
  await writePreview(mockup)
  // The row says each number with its own label.
  await writeBoardTexts(mockup, [
    [
      '2.415 download · 31/31 commit',
      '2.415 Download npm/anno · 31/31 Commit miei',
    ],
  ])
  if (state === 7) {
    // With no description of its own the page's is the whole subtitle.
    await writeBoardTexts(mockup, [
      [
        'Un modulo Expo che autentica l’app con un certificato client.',
        CONTENT.subtitle,
      ],
    ])
  }
  if (state === 8) {
    // The stub's finding is on the title: the field is data.
    await writeBoardTexts(mockup, [
      ['Avviso · tutti i campi · tedesco', 'Avviso · Titolo · tedesco'],
    ])
  }
  if (state === 8) {
    // The app's finding is a sentence, with its full stop.
    await writeBoardTexts(mockup, [
      ['Manca la traduzione', 'Manca la traduzione.'],
    ])
  }
}

const SCREENS = [
  { board: 'Progetto', states: [-1, ...PANELS.keys()] },
  { board: 'TProgetto', states: [-1] },
  { board: 'TProgettoD', states: [...PANELS.keys()] },
]

const CUT_SELECT = 'Fatti con un agente'

/** Our selector with cut words: its box, and the area and state of its text. */
const readCutSelect = (page: Page) =>
  page.getByRole('combobox', { name: CUT_SELECT }).evaluate((button) => {
    const toArea = (element: Element) => {
      const { left, top, width, height } = element.getBoundingClientRect()
      return { left, top, width, height }
    }
    const selector = button.closest('.astryx-selector')
    const words = [...button.querySelectorAll('span')].find(
      (span) => getComputedStyle(span).textOverflow === 'ellipsis',
    )
    const arrow = selector?.querySelector('.astryx-icon')
    if (!selector || !words || !arrow) {
      throw new Error('the selector lost its box, its words or its arrow')
    }
    return {
      box: toArea(selector),
      text: toArea(words),
      arrowLeft: arrow.getBoundingClientRect().left,
      words: words.textContent,
      isCut: words.scrollWidth > words.clientWidth,
    }
  })

/** The same select on the board: its box and the option it shows. */
const readBoardSelect = (mockup: Page) =>
  mockup.getByLabel(CUT_SELECT).evaluate((select: HTMLSelectElement) => {
    const { left, top, width, height } = select.getBoundingClientRect()
    return {
      box: { left, top, width, height },
      option: select.options[select.selectedIndex]?.text,
    }
  })

/**
 * A wanted difference: the board's native select cuts its words with no dots,
 * ours ends them with «…». Only the words' area is left out of the pictures, so
 * the box, the words and the area itself are checked against the board.
 */
function expectSameCutSelect(
  ours: Awaited<ReturnType<typeof readCutSelect>>,
  board: Awaited<ReturnType<typeof readBoardSelect>> | undefined,
) {
  if (!board) {
    throw new Error('the board was not read')
  }
  for (const side of ['left', 'top', 'width', 'height'] as const) {
    expect(ours.box[side], side).toBeCloseTo(board.box[side], 1)
  }
  // The same words, too long for the line: what shows is their start and «…».
  expect(ours.words).toBe(board.option)
  expect(ours.isCut).toBe(true)
  // The area stays off the board's border and our arrow.
  const { box } = board
  const { text } = ours
  expect(text.left).toBeGreaterThan(box.left + 1)
  expect(text.top).toBeGreaterThan(box.top + 1)
  expect(text.left + text.width).toBeLessThan(ours.arrowLeft)
  expect(text.top + text.height).toBeLessThan(box.top + box.height - 1)
}

test.describe('the project editor overlays its boards', () => {
  test.beforeEach(async ({ ownerPage }) => {
    await stubConvexQueriesByArgs(ownerPage, DATA)
  })

  for (const { board, states } of SCREENS) {
    for (const state of states) {
      const name = PANELS[state] ?? 'closed'
      test(`${board}, ${name}`, async ({ ownerPage, browser }) => {
        await openForBoard(ownerPage, board, '/cms/progetti/mtls')
        await ownerPage
          .getByRole('list', { name: 'Sezioni del progetto' })
          .waitFor()
        // The rules and the draft's changes answer after the form.
        await ownerPage.getByText('Un avviso, nessun blocco').waitFor()
        await ownerPage
          .getByRole('img', { name: 'Modificato in bozza' })
          .waitFor()
        if (state >= 0) {
          await openProjectSection(ownerPage, name)
        }
        // The assistant's boxes answer after the form.
        await ownerPage.waitForLoadState('networkidle')
        const prepare = async (mockup: Page) => {
          await writeProgetto(mockup, state)
          await relayoutSelects(mockup)
        }
        const height = await toBoardWindow(ownerPage, {
          browser,
          board,
          state,
          prepare,
        })
        // The row just pressed would stay under the pointer.
        await ownerPage.mouse.move(0, 0)
        // The AI panel on a phone: one selector's words are cut.
        const cut =
          board === 'TProgettoD' && PANELS[state] === 'AI'
            ? await readCutSelect(ownerPage)
            : undefined
        let drawn: Awaited<ReturnType<typeof readBoardSelect>> | undefined
        await expectToOverlayCmsBoard({
          page: ownerPage,
          browser,
          board,
          label: `${board}-${String(state)}`,
          // The boards name the open section `i`.
          // eslint-disable-next-line id-length
          state: { i: state },
          prepare: async (mockup) => {
            const width = mockup.viewportSize()?.width ?? 0
            await mockup.setViewportSize({ width, height })
            await prepare(mockup)
            if (cut) {
              drawn = await readBoardSelect(mockup)
            }
          },
          masks: cut ? [cut.text] : [],
        })
        if (cut) {
          expectSameCutSelect(cut, drawn)
        }
      })
    }
  }
})

/**
 * The board's example, ProgettoCampo: the problem has no title, which blocks;
 * the translation's warning stays.
 */
const NO_PROBLEM_TITLE_DATA = {
  ...DATA,
  'projects:listProjects': [{ ...ROW, blockCount: 1 }],
  'content:getEditableDraft': {
    ...DATA['content:getEditableDraft'],
    content: { ...CONTENT, problemTitle: '' },
  },
  'projects:listChecks': [
    {
      rule: 'project-problem-title',
      severity: 'block',
      collection: 'project',
      key: 'mtls',
      field: 'problemTitle',
      locale: 'it',
      message: '',
    },
    ...DATA['projects:listChecks'],
  ],
}

for (const board of ['ProgettoCampo', 'TProgettoCampo']) {
  test(`a row of Controlli leads to its field, as ${board} draws it`, async ({
    ownerPage,
    browser,
  }) => {
    await stubConvexQueriesByArgs(ownerPage, NO_PROBLEM_TITLE_DATA)
    await openForBoard(ownerPage, board, '/cms/progetti/mtls')
    await ownerPage.getByText('1 blocco, un avviso').waitFor()
    const checks = await openProjectSection(ownerPage, 'Controlli')
    await ownerPage
      .getByRole('button', { name: /^Manca il titolo del problema/ })
      .click()
    const title = ownerPage.getByRole('textbox', {
      name: 'Titolo del problema',
    })
    await expect(title).toBeFocused()
    await expect(title).toHaveAttribute('aria-invalid', 'true')
    await expect(checks).toBeHidden()
    // The assistant's boxes answer after the form.
    await ownerPage.waitForLoadState('networkidle')
    const prepare = (mockup: Page) => writeProgetto(mockup, 2)
    const height = await toBoardWindow(ownerPage, {
      browser,
      board,
      state: 2,
      prepare,
    })
    // The row just pressed would stay under the pointer.
    await ownerPage.mouse.move(0, 0)
    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board,
      label: board,
      // The boards name the open section `i`.
      // eslint-disable-next-line id-length
      state: { i: 2 },
      prepare: async (mockup) => {
        const width = mockup.viewportSize()?.width ?? 0
        await mockup.setViewportSize({ width, height })
        await prepare(mockup)
      },
    })
    // The picture kept the focus the row gave.
    await expect(title).toBeFocused()
  })
}

/**
 * Overlays the page on one state of a project board: its window as tall as
 * the board, its texts written as the app says them, the pointer moved off.
 */
async function expectProjectBoard({
  page,
  browser,
  board,
  state,
}: {
  page: Page
  browser: Browser
  board: string
  state: number
}) {
  const prepare = async (mockup: Page) => {
    await writeProgetto(mockup, state)
    await relayoutSelects(mockup)
  }
  const height = await toBoardWindow(page, { browser, board, state, prepare })
  // The row just pressed would stay under the pointer.
  await page.mouse.move(0, 0)
  await expectToOverlayCmsBoard({
    page,
    browser,
    board,
    label: board,
    // The boards name the open section `i`.
    // eslint-disable-next-line id-length
    state: { i: state },
    prepare: async (mockup) => {
      const width = mockup.viewportSize()?.width ?? 0
      await mockup.setViewportSize({ width, height })
      await prepare(mockup)
    },
  })
}

/**
 * The boards' example, ProgettoDate: not going on, started in August 2025 and
 * ended in 2019. The dates are saved as written; the end blocks.
 */
const END_BEFORE_START_DATA = {
  ...DATA,
  'projects:listProjects': [{ ...ROW, blockCount: 1 }],
  'content:getEditableDraft': {
    ...DATA['content:getEditableDraft'],
    fields: { ...FIELDS, endedOn: { year: 2019, month: 10 } },
  },
  'projects:listChecks': [
    {
      rule: 'project-period',
      severity: 'block',
      collection: 'project',
      key: 'mtls',
      field: 'endedOn.year',
      locale: null,
      message: '',
    },
    ...DATA['projects:listChecks'],
  ],
}

for (const board of ['ProgettoDate', 'TProgettoDate']) {
  test(`an end before the start is said under it and blocks, as ${board} draws it`, async ({
    ownerPage,
    browser,
  }) => {
    await stubConvexQueriesByArgs(ownerPage, END_BEFORE_START_DATA)
    await openForBoard(ownerPage, board, '/cms/progetti/mtls')
    await ownerPage.getByText('1 blocco, un avviso').waitFor()
    await openProjectSection(ownerPage, 'Scheda')
    const endYear = ownerPage.getByRole('spinbutton', { name: 'Fine · Anno' })
    await expect(endYear).toHaveAttribute('aria-invalid', 'true')
    // The assistant's boxes answer after the form.
    await ownerPage.waitForLoadState('networkidle')
    await expectProjectBoard({ page: ownerPage, browser, board, state: 0 })
    // The row of Controlli leads to the end year; on a phone the panel
    // covers the list, so Controlli opens from the panel's foot.
    await ownerPage
      .getByRole('button', { name: 'Controlli', exact: true })
      .click()
    await ownerPage
      .getByRole('button', { name: /^La fine è prima dell’inizio/ })
      .click()
    await expect(endYear).toBeFocused()
  })
}

/** What publish answers for ProgettoBloccato: the problem's title blocks. */
const BLOCKED_PUBLISH = {
  'content:publish': {
    returns: {
      status: 'blocked',
      findings: NO_PROBLEM_TITLE_DATA['projects:listChecks'],
    },
  },
}

for (const board of ['ProgettoBloccato', 'TProgettoBloccato']) {
  test(`a blocked publish says why beside its button, as ${board} draws it`, async ({
    ownerPage,
    browser,
  }) => {
    await stubConvexQueriesByArgs(
      ownerPage,
      NO_PROBLEM_TITLE_DATA,
      BLOCKED_PUBLISH,
    )
    await openForBoard(ownerPage, board, '/cms/progetti/mtls')
    await ownerPage.getByText('1 blocco, un avviso').waitFor()
    await openProjectSection(ownerPage, 'Controlli')
    await ownerPage
      .getByRole('button', { name: 'Pubblica il progetto' })
      .click()
    await ownerPage
      .getByRole('alert')
      .filter({ hasText: 'Pubblicazione bloccata dai controlli.' })
      .waitFor()
    await ownerPage.waitForLoadState('networkidle')
    const prepare = async (mockup: Page) => {
      await writeProgetto(mockup, 8)
    }
    const height = await toBoardWindow(ownerPage, {
      browser,
      board,
      state: 8,
      prepare,
    })
    // The button just pressed would stay under the pointer.
    await ownerPage.mouse.move(0, 0)
    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board,
      label: board,
      // The boards name the open section `i`.
      // eslint-disable-next-line id-length
      state: { i: 8 },
      prepare: async (mockup) => {
        const width = mockup.viewportSize()?.width ?? 0
        await mockup.setViewportSize({ width, height })
        await prepare(mockup)
      },
    })
  })
}

/** Controls a finger misses: less than 44px of them answer up and down. */
const findSmallTargets = (page: Page) =>
  page.evaluate(() => {
    const scope = document.querySelector('dialog[open]') ?? document.body
    const controls = scope.querySelectorAll<HTMLElement>(
      'main button, main select, main input, main textarea, dialog button, dialog select, dialog input, dialog textarea',
    )
    return [...controls]
      .filter((control) => {
        // The whole row or field answers for what is drawn smaller inside it:
        // a tap anywhere on a selector's box or on a list's row is its
        // button's.
        const parent = control.parentElement ?? control
        const isDrawnSmaller =
          parent.matches('.astryx-selector, li.astryx-item') ||
          // A switch's input is its own 44px target, taller than its row.
          (control instanceof HTMLInputElement &&
            control.getBoundingClientRect().height < 44)
        const target =
          control.closest('label') ?? (isDrawnSmaller ? parent : control)
        if (!scope.contains(target) || target.offsetParent === null) {
          return false
        }
        target.scrollIntoView({ block: 'center' })
        const box = target.getBoundingClientRect()
        if (box.width === 0 || box.height >= 44) {
          return false
        }
        const across = box.x + box.width / 2
        const middle = box.y + box.height / 2
        return [-21, 21].some(
          (offset) =>
            !target.contains(
              document.elementFromPoint(across, middle + offset),
            ),
        )
      })
      .map(
        (control) =>
          `${control.getAttribute('aria-label') ?? control.textContent} ${String(control.getBoundingClientRect().height)}`,
      )
  })

/** Panels or the page scrolled sideways. */
const findSideways = (page: Page) =>
  page.evaluate(() =>
    [
      document.documentElement,
      ...document.querySelectorAll('main, dialog, aside'),
    ]
      .filter((element) => element.scrollWidth > element.clientWidth + 1)
      .map((element) => element.tagName),
  )

const findCutTexts = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main *, aside *')]
      .filter(
        (element) =>
          getComputedStyle(element).textOverflow === 'ellipsis' &&
          element.scrollWidth > element.clientWidth,
      )
      .map((element) => element.textContent),
  )

test.describe('the project editor by touch', () => {
  test.use({ hasTouch: true, isMobile: true })

  // One panel per test: nine panels by five loads went past its time under load.
  for (const name of PANELS) {
    test(`${name} fits from 320 to 1024, is touchable and passes axe`, async ({
      ownerPage,
    }) => {
      // Five page loads, each with its panel opened and settled.
      test.slow()
      await stubConvexQueriesByArgs(ownerPage, DATA)
      const open = async () => {
        await ownerPage.goto('/cms/progetti/mtls')
        await openProjectSection(ownerPage, name)
        await ownerPage.waitForLoadState('networkidle')
        await settleAnimations(ownerPage)
      }
      for (const width of [320, 390, 768, 1024]) {
        await ownerPage.setViewportSize({ width, height: 844 })
        await open()
        expect(await findSideways(ownerPage), String(width)).toEqual([])
      }
      // Still at 1024: nothing the panel says is cut.
      expect.soft(await findCutTexts(ownerPage), 'cut').toEqual([])
      await ownerPage.setViewportSize({ width: 390, height: 844 })
      await open()
      expect.soft(await findSmallTargets(ownerPage)).toEqual([])
      expect(
        (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
      ).toEqual([])
    })
  }
})

/** The example project with another title. */
const withTitle = (title: string) => ({
  ...DATA,
  'content:getEditableDraft': {
    ...DATA['content:getEditableDraft'],
    content: { ...CONTENT, title },
  },
})

const LONG_TITLE =
  'Expo Mutual TLS: certificato client per iOS e Android con la stessa API'

/** ProgettoTitolo with Problema open, TProgettoTitolo closed. */
for (const { board, state } of [
  { board: 'ProgettoTitolo', state: 2 },
  { board: 'TProgettoTitolo', state: -1 },
]) {
  test(`a long title wraps beside its actions, as ${board} draws it`, async ({
    ownerPage,
    browser,
  }) => {
    await stubConvexQueriesByArgs(ownerPage, withTitle(LONG_TITLE))
    await openForBoard(ownerPage, board, '/cms/progetti/mtls')
    await ownerPage.getByText('Un avviso, nessun blocco').waitFor()
    await ownerPage.getByRole('img', { name: 'Modificato in bozza' }).waitFor()
    const name = PANELS[state]
    if (name !== undefined) {
      await openProjectSection(ownerPage, name)
    }
    // The assistant's boxes answer after the form.
    await ownerPage.waitForLoadState('networkidle')
    await expectProjectBoard({ page: ownerPage, browser, board, state })
  })
}

test.describe('a long title on a phone', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('a title with no spaces wraps inside a 320 px screen', async ({
    ownerPage,
  }) => {
    await stubConvexQueriesByArgs(
      ownerPage,
      withTitle('Expomutualtlscertificatoclientperiosandroidconlastessaapi'),
    )
    await ownerPage.setViewportSize({ width: 320, height: 844 })
    await ownerPage.goto('/cms/progetti/mtls')
    const heading = ownerPage.getByRole('heading', { level: 1 })
    await heading.waitFor()

    expect(await findSideways(ownerPage)).toEqual([])
    // A word too wide for its column would run under the card's clipped edge.
    expect(
      await heading.evaluate(
        (element) => element.getBoundingClientRect().right <= window.innerWidth,
      ),
    ).toBe(true)
  })
})
