/* eslint-disable id-length -- The boards' own state is `i`. */
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { CMS_SITE_SETTINGS_MESSAGES } from '../src/shared/i18n/cms-site-messages'
import { writeAiBoxes, writeProposal } from './ai-board'
import { test } from './cms-test'
import { relayoutSelects } from './relayout-selects'
import {
  BOARD_SAVED_AT,
  expectSheetScreenToOverlay,
  stubSiteBoard,
  writeRowMarkFont,
  writeTouchFields,
} from './sito-boards'
import { waitForStillness } from './stillness.fixture'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'

/** Navigazione e SEO against Navigazione, NavigazioneIndirizzi and the phone. */

/** A description of exactly `length` characters, none lost to trimming. */
const toText = (length: number) =>
  length === 0
    ? ''
    : `${'La descrizione che hai scritto. '.repeat(8).slice(0, length - 1)}.`

const CV_HINT = 'Porta al CV indicato in Profilo.'
const PREFIX_HINT = 'Prefisso lingua (/en/…) per tutte, tranne l’italiano'
const STICKY_PANEL_CSS = `
  @media (min-width: 1101px) {
    aside.dr { position: sticky; top: 0; height: 100vh; align-self: flex-start }
    aside.dr > .db { min-height: 0; overflow-y: auto }
  }`
const REDIRECT_HINT =
  'Un :nome nel vecchio indirizzo si ripete nel nuovo; niente catene, niente indirizzi di altri siti.'
/** The proposal the Note panel's board draws, ready to be decided. */
const PROPOSAL = {
  id: 'proposal',
  target: {
    kind: 'field',
    collection: 'siteSettings',
    key: 'site',
    field: 'seo.notes.description',
    locale: 'it',
  },
  mode: 'seo-description',
  status: 'ready',
  before: '',
  after:
    'Note su agenti AI, architettura e mobile: casi reali dai miei progetti.',
  rationale: 'Riassume i temi delle note già pubblicate.',
  model: 'claude-sonnet-5-5',
  estimatedCostUsd: 0.002,
  createdAt: BOARD_SAVED_AT,
}

const entry = (length = 0, title = '') => ({
  title,
  description: toText(length),
  ogMediaId: null,
})

const SITE_DRAFT = {
  collection: 'siteSettings',
  revision: 4,
  savedAt: BOARD_SAVED_AT,
  fields: {
    menu: ['projects', 'notes', 'careerPath'].map((section) => ({
      section,
      isVisible: true,
    })),
    isCvButtonVisible: true,
    keepsPageOnLanguageSwitch: true,
    isSitemapEnabled: true,
    isPersonDataEnabled: true,
    locales: { en: true, fr: true, de: true },
    redirects: [],
  },
  content: {
    labels: { projects: '', notes: '', careerPath: '', cv: '' },
    seo: {
      home: entry(132, 'Anders Planck · Software Engineer'),
      projects: entry(98),
      careerPath: entry(110),
      notes: entry(),
      project: entry(),
      note: entry(),
      notFound: entry(0, 'Pagina non trovata'),
    },
  },
}

async function openBoard(page: Page, board: string) {
  await stubSiteBoard(
    page,
    {
      // The boards' one image: what another spec uploaded, or nothing, is
      // no part of the comparison.
      'media:listMedia': {
        media: [{ mediaId: 'og', kind: 'image', fileName: 'og-home.png' }],
      },
      'projects:listChoices': [
        { key: 'expo', title: 'Expo Mutual TLS', colorToken: 'accent' },
      ],
      'ai:getStatus': {
        isConfigured: true,
        budgetUsd: 10,
        spentUsd: 0,
        pendingCount: 0,
        requestCount: 0,
      },
      'ai:listSuggestions': (asked: { target: { field: string } }) =>
        asked.target.field === PROPOSAL.target.field ? [PROPOSAL] : [],
      'notes:listNotes': [
        {
          key: 'expo',
          title: 'Expo Mutual TLS',
          topic: 'mobile',
          locales: ['it'],
          publication: { status: 'draft' },
          readingMinutes: null,
          updatedAt: BOARD_SAVED_AT,
        },
      ],
    },
    {
      siteSettings: SITE_DRAFT,
      profile: {
        collection: 'profile',
        revision: 1,
        savedAt: BOARD_SAVED_AT,
        fields: { cvMediaId: null },
        content: {},
      },
    },
  )
  await openForBoard(page, board, '/cms/navigazione')
  await expect(page.getByText('Salvato · 14:32')).toBeVisible()
  await expect(page.getByText('Nessun CV')).toBeVisible()
}

/** A row by the start of its name; a panel, when open, is closed by Escape. */
async function openRow(page: Page, title: string) {
  await page.getByRole('button', { name: new RegExp(`^.?.?${title} `) }).click()
  await page.mouse.move(0, 0)
  // The picture waits for the panel itself: nothing else says it is there yet.
  const panel = page.getByRole('complementary').or(page.getByRole('dialog'))
  await expect(panel.getByRole('heading').first()).toBeVisible()
  let box = ''
  await expect
    .poll(async () => {
      const previous = box
      box = JSON.stringify(await panel.boundingBox())
      return box === previous
    })
    .toBe(true)
  // A page's panel offers Media's images once they are read.
  for (const select of await page.locator('select').all()) {
    await expect(select).toBeEnabled()
  }
  await waitForStillness(page)
}

/** A line the screen says and the board does not, after `selector`. */
function addLine(mockup: Page, selector: string, line: string) {
  return mockup.evaluate(
    ([target, text]) => {
      const element = document.querySelector(target ?? '')
      if (element) {
        const added = document.createElement('span')
        added.textContent = text ?? ''
        added.setAttribute(
          'style',
          'font-size:12px;color:#474747;line-height:16.8px',
        )
        element.after(added)
      }
    },
    [selector, line],
  )
}

/**
 * What the screen says and the board does not: where the CV button leads, and
 * the address prefix of each language (text, as resolution 18 asks). The marks'
 * arrow is drawn in the page's font.
 */
async function writeDifferences(mockup: Page) {
  await writeRowMarkFont(mockup)
  // The panel stays in the window, as ours does when a page is longer.
  await mockup.addStyleTag({ content: STICKY_PANEL_CSS })
  // Each SEO row says whether the page has an image; none has one here.
  await mockup.evaluate(() => {
    for (const line of document.querySelectorAll('.list small')) {
      const pill = line.closest('[class~="t"]')?.nextElementSibling
      if (/\d+ \/ 155|mancante|dal so/.test(pill?.textContent ?? '')) {
        line.textContent = `${line.textContent} · senza immagine`
      }
    }
  })
  await addLine(mockup, '.stack .list', CV_HINT)
  await addLine(
    mockup,
    '.dr .db > .list:has([aria-label="English"])',
    PREFIX_HINT,
  )
  await addLine(mockup, '.dr .db > section.grey:has(h3)', REDIRECT_HINT)
}

const { aiHint, aiModes } = CMS_SITE_SETTINGS_MESSAGES

/**
 * One box for each of the two texts, where the board draws one on Note and none
 * elsewhere. Note's description keeps the board's box, with its proposal.
 */
async function writeAssistants(mockup: Page, title: string) {
  const boxes = [
    { after: 'Titolo', hint: aiHint, modes: [aiModes['seo-title']] },
    {
      after: 'Descrizione',
      hint: aiHint,
      modes: [aiModes['seo-description']],
    },
  ]
  if (title === 'Home') {
    await writeAiBoxes(mockup, boxes)
  }
  if (title === 'Note') {
    await writeAiBoxes(mockup, boxes.slice(0, 1), { isDrawnKept: true })
    await writeProposal(mockup, {
      before: PROPOSAL.before,
      modes: [aiModes['seo-description']],
    })
  }
}

/** The address the board shows written and not yet added. */
async function fillAddress(page: Page) {
  await page.getByLabel('Vecchio indirizzo').fill('/vecchia-pagina')
  await page.getByLabel('Nuovo indirizzo').fill('/lavori')
  await page.getByLabel('Nuovo indirizzo').blur()
}

/**
 * The board writes a placeholder where a panel shows its page's own words: the
 * stored description, or where a template takes it from.
 */
function writeDescriptions(mockup: Page) {
  return mockup.evaluate(
    (written) => {
      for (const panel of document.querySelectorAll('aside.dr')) {
        const title = panel.querySelector('h2')?.textContent ?? ''
        const [preview, value] = written[title] ?? []
        const line = [
          ...panel.querySelectorAll<HTMLElement>('section.grey span'),
        ].find((span) => /^(La|Senza) descrizione/.test(span.textContent))
        const area = panel.querySelector('textarea')
        if (line && preview !== undefined) {
          line.textContent = preview
          // Words the page uses, not a warning: the colour of the others.
          line.style.color = '#474747'
        }
        if (area && value !== undefined) {
          area.value = value
        }
        for (const small of panel.querySelectorAll('small')) {
          // The board's own slip: the badge's words before "caratteri".
          small.textContent = small.textContent.replace(
            /^(dal \w+) caratteri$/,
            '$1',
          )
        }
      }
    },
    {
      Home: [toText(132), toText(132)],
      Lavori: [toText(98), toText(98)],
      Percorso: [toText(110), toText(110)],
      // None written: the public page uses its own (`notes.intro`).
      Note: [
        'Come costruisco software con gli agenti senza perdere il controllo, e cosa imparo dai progetti. Scritte in Markdown, in quattro lingue quando le traduco.',
      ],
      Progetto: ['dal sottotitolo'],
      Nota: ['dal sommario'],
    } as Record<string, string[]>,
  )
}

const PANELS = [
  [0, 'Home'],
  [2, 'Progetto'],
  [4, 'Note'],
  [6, '404'],
  [7, 'Lingue'],
  [9, 'Indicizzazione'],
] as const

test('Navigazione, with the panel closed', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'Navigazione')

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'Navigazione',
    label: 'Navigazione-chiuso',
    state: { i: -1 },
    prepare: writeDifferences,
  })
})

for (const [state, title] of PANELS) {
  test(`Navigazione, ${title} open`, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, 'Navigazione')
    await openRow(ownerPage, title)

    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board: 'Navigazione',
      label: `Navigazione-${title}`,
      state: { i: state },
      prepare: async (mockup) => {
        await writeDifferences(mockup)
        await writeDescriptions(mockup)
        await writeAssistants(mockup, title)
        await relayoutSelects(mockup)
      },
    })
  })
}

test('NavigazioneIndirizzi', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'NavigazioneIndirizzi')
  await openRow(ownerPage, 'Indirizzi cambiati')
  await fillAddress(ownerPage)

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'NavigazioneIndirizzi',
    prepare: async (mockup) => {
      await writeDifferences(mockup)
      await relayoutSelects(mockup)
    },
  })
})

test('TNavigazione', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'TNavigazione')

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'TNavigazione',
    prepare: async (mockup) => {
      await writeDifferences(mockup)
      await writeTouchFields(mockup)
    },
  })
})

for (const [board, title] of [
  ['TNavigazioneD', 'Note'],
  ['TNavigazioneIndirizzi', 'Indirizzi cambiati'],
] as const) {
  test(board, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, board)
    await openRow(ownerPage, title)
    if (board === 'TNavigazioneIndirizzi') {
      await fillAddress(ownerPage)
    }

    await expectSheetScreenToOverlay(
      { page: ownerPage, browser },
      board,
      async (mockup) => {
        await writeDifferences(mockup)
        await writeDescriptions(mockup)
        await writeAssistants(mockup, title)
        await relayoutSelects(mockup)
        await writeTouchFields(mockup)
      },
      [],
    )
  })
}

/** The menu's words that are wider than the room their field gives them. */
function readCutWords() {
  const fields = [
    ...document.querySelectorAll<HTMLInputElement>('main li input[type=text]'),
  ]
  if (fields.length !== 4) {
    return [`${String(fields.length)} menu fields`]
  }
  return fields.flatMap((input) => {
    const style = getComputedStyle(input)
    const word = document.createElement('span')
    for (const property of [
      'fontFamily',
      'fontSize',
      'fontWeight',
      'fontStyle',
      'letterSpacing',
      'fontFeatureSettings',
      'fontVariationSettings',
    ] as const) {
      word.style[property] = style[property]
    }
    word.style.whiteSpace = 'pre'
    word.textContent = input.value || input.placeholder
    document.body.append(word)
    const needed = Math.ceil(word.getBoundingClientRect().width)
    word.remove()
    const room =
      input.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight)
    return needed > room ? [`${word.textContent} ${String(needed - room)}`] : []
  })
}

async function openScreen(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 })
  await page.goto('/cms/navigazione')
  await expect(page.getByRole('button', { name: /^Home / })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

test('the handle shows it can be dragged and moves with the keyboard', async ({
  ownerPage,
}) => {
  await openScreen(ownerPage)
  const handle = ownerPage.getByRole('button', { name: /^Sposta Lavori:/ })
  await expect(handle).toHaveCSS('cursor', 'grab')
  // The board's colour, 5.4:1 on the row.
  await expect(handle).toHaveCSS('color', 'rgb(106, 106, 106)')
  await handle.focus()
  await ownerPage.keyboard.press('Shift+Tab')
  await ownerPage.keyboard.press('Tab')
  await expect(handle).toBeFocused()
  await expect(handle).not.toHaveCSS('outline-style', 'none')

  await ownerPage.keyboard.press('ArrowDown')
  await expect(handle).toHaveAttribute('aria-label', /posizione 2 di 3/)
  await ownerPage.keyboard.press('ArrowUp')
  await expect(handle).toHaveAttribute('aria-label', /posizione 1 di 3/)
  await expect(ownerPage.getByText(/^Salvato · /)).toBeVisible()
})

test('a row opens from the keyboard, and Escape gives the focus back', async ({
  ownerPage,
}) => {
  await openScreen(ownerPage)
  for (const name of [/^Home /, /Indirizzi cambiati /]) {
    const row = ownerPage.getByRole('button', { name })
    await row.focus()
    await ownerPage.keyboard.press('Enter')
    const close = ownerPage.getByRole('button', { name: 'Chiudi', exact: true })
    await expect(close).toBeVisible()
    await ownerPage.keyboard.press('Escape')
    await expect(close).toHaveCount(0)
    await expect(row).toBeFocused()
  }
})

for (const [, title] of PANELS) {
  test(`no accessibility violation with ${title} open`, async ({
    ownerPage,
  }) => {
    await openScreen(ownerPage)
    await openRow(ownerPage, title)
    // A panel still fading in reads as low contrast.
    await waitForStillness(ownerPage)

    const { violations } = await new AxeBuilder({ page: ownerPage }).analyze()

    expect(violations.map(({ id }) => id)).toEqual([])
  })
}

// 349px is the first width where every language's words fit beside their
// address or warning: German's «Werdegang» is the last to.
for (const locale of ['IT', 'EN', 'FR', 'DE']) {
  test(`menu words are whole from 320 to 400px, ${locale}`, async ({
    ownerPage,
  }) => {
    // No CV: the warning leaves its word the least room.
    await openBoard(ownerPage, 'TNavigazione')
    await ownerPage.getByRole('radio', { name: locale }).click()
    await expect(ownerPage.getByText('Nessun CV')).toBeVisible()
    await ownerPage.evaluate(() => document.fonts.ready)

    const cut: string[] = []
    for (let width = 320; width <= 400; width++) {
      await ownerPage.setViewportSize({ width, height: 900 })
      cut.push(
        ...(await ownerPage.evaluate(readCutWords)).map(
          (word) => `${String(width)}px ${word}`,
        ),
      )
    }
    expect(cut).toEqual([])
  })
}

for (const [width, isUnder] of [
  [348, true],
  [349, false],
] as const) {
  test(`a menu address is under its word at ${String(width)}px: ${String(isUnder)}`, async ({
    ownerPage,
  }) => {
    await openScreen(ownerPage, width)

    const field = await ownerPage
      .getByRole('main')
      .getByRole('textbox', { name: /Lavori/ })
      .boundingBox()
    const path = await ownerPage
      .getByText('/lavori', { exact: true })
      .boundingBox()
    expect((path?.y ?? 0) >= (field?.y ?? 0) + (field?.height ?? 0)).toBe(
      isUnder,
    )
  })
}
