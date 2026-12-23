import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { CMS_PROJECT_MESSAGES } from '../src/shared/i18n/cms-project-messages'
import { stubConvexQueriesByArgs } from './cms-content-stub'
import { openProjectSection, settleAnimations } from './cms-editor'
import { test } from './cms-test'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'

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
  links: { repo: 'github.com/…', npm: 'npmjs.com/package/…', live: '' },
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

const metric = (
  key: string,
  label: string,
  display: string,
  figure: { value: number; total: number | null },
) => ({ key, label, display, figure })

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
      metric('expo-downloads', 'Download npm/anno', '2.415', {
        value: 2415,
        total: null,
      }),
      metric('expo-commits', 'Commit miei', '31/31', { value: 31, total: 31 }),
      metric('agent-commits', 'Commit con un agente', '0', {
        value: 0,
        total: null,
      }),
      metric('my-commits', 'Commit miei', '31', { value: 31, total: null }),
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
        isNew: false,
        changes: [{ field: 'subtitle', locale: 'it', before: 'a', after: 'b' }],
      },
    ],
    findings: [],
  },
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

interface AiBox {
  /** The board's label of the field the box follows. */
  after: string
  hint?: string
  modes: readonly string[]
}

const PROSE = [
  'Riscrivi',
  'Accorcia',
  'Rendi più chiaro',
  'Verifica le affermazioni',
]
const AI_FOOTNOTE =
  'Non aggiunge numeri: se servono, li prende dalle Fonti. Ogni modifica resta in bozza finché non pubblichi.'
const SPARKLE =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z"/></svg>'

/**
 * The assistant's boxes as the screen has them: `features/ai-assist` offers
 * every request the text allows and says its rule under them; a box the board
 * does not draw is a text the backend can also help with.
 */
const AI_BOXES: Record<number, readonly AiBox[]> = {
  0: [
    {
      after: 'Sottotitolo',
      hint: 'Riscrive, accorcia, chiarisce o verifica le affermazioni.',
      modes: PROSE,
    },
  ],
  4: [
    { after: 'AI nello sviluppo', modes: PROSE },
    { after: 'AI nel prodotto', modes: PROSE },
  ],
  7: [
    {
      after: 'Titolo per i motori di ricerca',
      modes: ['Proponi il titolo SEO'],
    },
    {
      after: 'Descrizione per i motori di ricerca',
      hint: 'Parte dai testi già scritti qui.',
      modes: ['Proponi la descrizione SEO'],
    },
  ],
}

/** Writes the boxes in the boards' own markup, after their fields. */
async function writeAiBoxes(mockup: Page, boxes: readonly AiBox[]) {
  await mockup.evaluate(
    ({ list, footnote, sparkle }) => {
      for (const drawn of document.querySelectorAll('.dr section.grey')) {
        if (drawn.textContent.includes('Assistente AI')) {
          drawn.remove()
        }
      }
      const small = (text: string) => `<p class="k" >${text}</p>`
      for (const { after, hint, modes } of list) {
        const buttons = modes
          .map(
            (mode) =>
              `<button class="btn" style="background:#fff">${sparkle.replace('width="18" height="18"', 'width="16" height="16"')}${mode}</button>`,
          )
          .join('')
        const field = [...document.querySelectorAll('.dr label.f')].find(
          (label) => label.querySelector('span')?.textContent === after,
        )
        field?.insertAdjacentHTML(
          'afterend',
          `<section class="grey" style="gap:10px"><div class="spl"><span style="display:flex;gap:8px;align-items:center;font-weight:600">${sparkle}Assistente AI</span><span class="k">propone · decidi tu</span></div>${hint === undefined ? '' : small(hint)}<div style="display:flex;flex-wrap:wrap;gap:8px">${buttons}</div>${small(footnote)}</section>`,
        )
      }
    },
    { list: boxes, footnote: AI_FOOTNOTE, sparkle: SPARKLE },
  )
}

/** What the screen has and the board does not draw: nothing is taken away. */
async function writeExtras(mockup: Page, state: number) {
  const { whenTextHelp, nextNote, seoSlugHelp, isHiddenHelp, whenText } =
    CMS_PROJECT_MESSAGES.fields
  await mockup.evaluate(
    ({ panel, copy }) => {
      const body = document.querySelector('.dr .db') ?? document.body
      const add = (parent: Element, tag: string, text: string, of = 'k') => {
        const element = document.createElement(tag)
        element.className = of
        element.textContent = text
        parent.append(element)
        return element
      }
      const find = (selector: string, text: string) => {
        const found = [...document.querySelectorAll(selector)].find(
          (element) => element.textContent.trim() === text,
        )
        if (found === undefined) {
          throw new Error(`The board has no ${text}`)
        }
        return found
      }
      if (panel === 0) {
        // Hiding says what it does, and the period can be said in words.
        const hidden = find('.dr span, .dr b', 'Nascosto dal sito')
        add(hidden.closest('.t') ?? hidden, 'small', copy.isHiddenHelp, '')
        const field = add(body, 'label', '', 'f')
        add(field, 'span', copy.whenText, '')
        const input = add(field, 'input', '', 'in') as HTMLInputElement
        input.placeholder = copy.whenTextHelp
        // The arrow falls back to the app's own font.
        add(body, 'p', copy.nextNote).style.fontFamily =
          'Figtree, system-ui, sans-serif'
      }
      if (panel === 2) {
        // The assistant shows the text it starts from, what the run cost, the
        // other requests and the month's budget.
        const box = document.querySelector('.dr section.grey') ?? document.body
        const proposal = find('.dr section.grey *', 'Proposta')
        // Two lines that belong together sit 4px apart, as on the screen.
        const pair = (first: string, second: string) => {
          const group = document.createElement('div')
          group.setAttribute(
            'style',
            'display:flex;flex-direction:column;gap:4px',
          )
          add(group, 'p', first)
          add(group, 'p', second)
          return group
        }
        const current = pair('Testo attuale', copy.before)
        const before = current.lastElementChild as HTMLElement
        before.style.textDecoration = 'line-through'
        proposal.before(current)
        box.append(
          pair(
            'Proposta pronta: decidi tu.',
            'sonnet-5-5 · costo stimato 0,002 USD',
          ),
        )
        const requests = add(box, 'div', '', '')
        requests.setAttribute('style', 'display:flex;flex-wrap:wrap;gap:8px')
        for (const mode of copy.modes) {
          const button = add(requests, 'button', '', 'btn')
          button.style.background = '#fff'
          // The buttons' icon is the small one.
          button.innerHTML = copy.sparkle.replaceAll('"18"', '"16"') + mode
        }
        box.append(pair(copy.footnote, 'Questo mese 0,00 USD su 10,00 USD'))
      }
      if (panel === 7) {
        add(body, 'p', copy.seoSlugHelp).style.marginTop = '-12px'
      }
      if (panel === 8) {
        // The app's finding is a sentence, with its full stop.
        find('.dr b', 'Manca la traduzione').append('.')
      }
      if (panel === 3) {
        // A tag may also follow the slab or wear the neutral veil.
        const row = add(body, 'div', '', '')
        row.setAttribute('style', 'display:flex;gap:8px;margin-top:-12px')
        add(row, 'button', 'Come la lastra', 'btn')
        add(row, 'button', 'Velo neutro', 'btn')
      }
    },
    {
      panel: state,
      copy: {
        whenText,
        whenTextHelp,
        nextNote,
        seoSlugHelp,
        isHiddenHelp,
        before: CONTENT.problem,
        footnote: AI_FOOTNOTE,
        sparkle: SPARKLE,
        modes: [...PROSE, 'Trova le ripetizioni'],
      },
    },
  )
}

/** The approved CMS theme's ink on the project colours is not the boards'. */
const THEME_INKS: Record<string, string> = {
  'rgb(0, 49, 111)': '#003978',
  'rgb(92, 35, 0)': '#622700',
  'rgb(74, 55, 0)': '#4b3900',
  'rgb(8, 57, 67)': '#00463d',
  'rgb(77, 11, 92)': '#5c0e6c',
}

/**
 * The sketch wears the public page's colours: an accent project has its third
 * face teal, the boards' example draws it blue.
 */
async function writePreview(mockup: Page) {
  await mockup.evaluate((inks) => {
    for (const face of document.querySelectorAll<HTMLElement>(
      '[role="img"] div[style*="backface-visibility"]',
    )) {
      if (face.style.background === 'rgb(185, 215, 255)') {
        face.style.background = '#a9e2d6'
        face.style.color = '#083943'
      }
    }
    for (const element of document.querySelectorAll<HTMLElement>(
      '[style*="color"]',
    )) {
      element.style.color = inks[element.style.color] ?? element.style.color
    }
  }, THEME_INKS)
}

/** What the screen says differently from the board, state by state. */
async function writeProgetto(mockup: Page, state: number) {
  await writePreview(mockup)
  // The screen's panel is as tall as the window with its footer pinned: the
  // boards' one grows with its fields and ends between two pixels.
  if ((mockup.viewportSize()?.width ?? 0) > 500) {
    await mockup.addStyleTag({
      content:
        '.dr.dr { height: 100vh } .dr .db.db { flex: 1 1 0; min-height: 0; overflow: hidden } .dr .db.db > * { flex-shrink: 0 }',
    })
  }
  // On a phone every control is at least 44px to the touch: the boards'
  // fields are 40px.
  if ((mockup.viewportSize()?.width ?? 0) < 500) {
    await mockup.addStyleTag({
      content:
        '.dr.dr input.in, .dr.dr select.in { height: 44px } .dr.dr textarea.in[rows="1"] { height: 46px }',
    })
  }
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
    // A finding says its rule, field and language.
    await writeBoardTexts(mockup, [
      ['Avviso · tutti i campi · tedesco', 'Avviso · Titolo · DE'],
    ])
  }
  const boxes = AI_BOXES[state]
  if (boxes !== undefined) {
    await writeAiBoxes(mockup, boxes)
  }
  await writeExtras(mockup, state)
}

/**
 * The boards' panel makes the page as tall as its fields, ours scrolls inside:
 * both windows take the height that shows all of them.
 */
async function toPanelHeight(page: Page): Promise<number> {
  const size = page.viewportSize() ?? { width: 0, height: 0 }
  let height = size.height
  for (let pass = 0; pass < 3; pass += 1) {
    height += await page.evaluate(() =>
      Math.max(
        0,
        ...[...document.querySelectorAll('aside *, dialog *')].map((element) =>
          /auto|scroll/.test(getComputedStyle(element).overflowY)
            ? element.scrollHeight - element.clientHeight
            : 0,
        ),
      ),
    )
    await page.setViewportSize({ width: size.width, height })
  }
  return height
}

const SCREENS = [
  { board: 'Progetto', states: [-1, ...PANELS.keys()] },
  { board: 'TProgetto', states: [-1] },
  { board: 'TProgettoD', states: [...PANELS.keys()] },
]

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
        const height = await toPanelHeight(ownerPage)
        // The row just pressed would stay under the pointer.
        await ownerPage.mouse.move(0, 0)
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
            await writeProgetto(mockup, state)
          },
        })
      })
    }
  }
})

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

  test('its panels fit from 320 to 1024, are touchable and pass axe', async ({
    ownerPage,
  }) => {
    // Nine panels, each at four widths.
    test.slow()
    await stubConvexQueriesByArgs(ownerPage, DATA)
    const open = async (name: string) => {
      await ownerPage.goto('/cms/progetti/mtls')
      await openProjectSection(ownerPage, name)
      await ownerPage.waitForLoadState('networkidle')
      await settleAnimations(ownerPage)
    }
    for (const name of PANELS) {
      for (const width of [320, 390, 768, 1024]) {
        await ownerPage.setViewportSize({ width, height: 844 })
        await open(name)
        expect(
          await findSideways(ownerPage),
          `${name} ${String(width)}`,
        ).toEqual([])
      }
      // Still at 1024: nothing the panel says is cut.
      expect.soft(await findCutTexts(ownerPage), `${name} cut`).toEqual([])
      await ownerPage.setViewportSize({ width: 390, height: 844 })
      await open(name)
      expect.soft(await findSmallTargets(ownerPage), name).toEqual([])
      expect(
        (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
        name,
      ).toEqual([])
    }
  })
})
