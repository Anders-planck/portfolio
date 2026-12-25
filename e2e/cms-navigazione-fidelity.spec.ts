/* eslint-disable id-length -- The boards' own state is `i`. */
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { test } from './cms-test'
import { relayoutSelects } from './relayout-selects'
import {
  BOARD_SAVED_AT,
  expectSheetScreenToOverlay,
  stubSiteBoard,
} from './sito-boards'
import { waitForStillness } from './stillness.fixture'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'

/**
 * Navigazione e SEO against Navigazione, NavigazioneIndirizzi,
 * NavigazioneIndirizziErrori and the phone.
 */

/** A description of exactly `length` characters, none lost to trimming. */
const toText = (length: number) =>
  length === 0
    ? ''
    : `${'La descrizione che hai scritto. '.repeat(8).slice(0, length - 1)}.`

const STICKY_PANEL_CSS = `
  @media (min-width: 1101px) {
    aside.dr { position: sticky; top: 0; height: 100vh; align-self: flex-start }
    aside.dr > .db { min-height: 0; overflow-y: auto }
  }`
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

/** The board's own redirect: it would cover a note that is online. */
const COVERING = { from: '/note/review-agenti', to: '/note', status: 301 }

/** What the publish rule says about it (`redirectrule.ts`). */
const COVERING_FINDING = {
  collection: 'siteSettings',
  key: 'site',
  rule: 'redirect-live',
  field: 'redirects.0.from',
  address: COVERING.from,
  severity: 'block',
  locale: null,
  message: 'A page of the site answers at this address',
}

const isErrorBoard = (board: string) => board.endsWith('IndirizziErrori')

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
      // The rules on the board's draft, not on the one another spec saved.
      'content:getDraftFindings': isErrorBoard(board) ? [COVERING_FINDING] : [],
    },
    {
      siteSettings: isErrorBoard(board)
        ? {
            ...SITE_DRAFT,
            fields: { ...SITE_DRAFT.fields, redirects: [COVERING] },
          }
        : SITE_DRAFT,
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
  // The assistant's boxes size the panel: until they answer it is shorter,
  // and a body it cannot yet scroll keeps no scroll position.
  await expect(panel.getByText('Sto controllando l’assistente…')).toHaveCount(0)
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

/** What the screen says and the board does not, as data. */
async function writeDifferences(mockup: Page) {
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
}

/** The board's TNavigazioneD state: Note's body scrolled to its proposal. */
const NOTE_BODY_SCROLL = 164

function scrollSheetBody(page: Page, selector: string) {
  return page.locator(selector).evaluate((body, top) => {
    body.scrollTop = top
  }, NOTE_BODY_SCROLL)
}

/** The address the board shows written and not yet added. */
async function fillAddress(page: Page) {
  await page.getByLabel('Vecchio indirizzo').fill('/vecchia-pagina')
  await page.getByLabel('Nuovo indirizzo').fill('/lavori')
  await page.getByLabel('Nuovo indirizzo').blur()
}

/** The board's form: a fixed address, refused by «Aggiungi». */
async function addFixedAddress(page: Page) {
  const from = page.getByLabel('Vecchio indirizzo')
  await from.fill('/projects/:slug')
  await page.getByLabel('Nuovo indirizzo').fill('/lavori')
  await page.getByRole('button', { name: 'Aggiungi' }).click()
  await expect(from).toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('button', { name: 'Aggiungi' }).blur()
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
        }
        if (area && value !== undefined) {
          area.value = value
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

test('NavigazioneIndirizziErrori', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'NavigazioneIndirizziErrori')
  await openRow(ownerPage, 'Indirizzi cambiati')
  await addFixedAddress(ownerPage)

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'NavigazioneIndirizziErrori',
    prepare: async (mockup) => {
      await writeDifferences(mockup)
      await relayoutSelects(mockup)
    },
  })
})

/** The boards' menu word past its 40 characters, held back with its error. */
async function writeLongLabel(page: Page) {
  const field = page.getByLabel('Nome nel menu · Percorso')
  await field.fill('Percorso: esperienze, formazione e lingue parlate')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(
    page.getByText('Non salvato: correggi il campo segnato'),
  ).toBeVisible()
  // The boards draw the field without the focus.
  await field.blur()
}

test('NavigazioneLimite', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'NavigazioneLimite')
  await writeLongLabel(ownerPage)
  await openRow(ownerPage, 'Note')

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'NavigazioneLimite',
    prepare: async (mockup) => {
      await writeDifferences(mockup)
      await writeDescriptions(mockup)
      await relayoutSelects(mockup)
    },
  })
})

test('TNavigazioneLimite', async ({ ownerPage, browser }) => {
  await openBoard(ownerPage, 'TNavigazioneLimite')
  await writeLongLabel(ownerPage)

  await expectToOverlayCmsBoard({
    page: ownerPage,
    browser,
    board: 'TNavigazioneLimite',
    prepare: async (mockup) => {
      await writeDifferences(mockup)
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
    },
  })
})

for (const [board, title] of [
  ['TNavigazioneD', 'Note'],
  ['TNavigazioneIndirizzi', 'Indirizzi cambiati'],
  ['TNavigazioneIndirizziErrori', 'Indirizzi cambiati'],
] as const) {
  test(board, async ({ ownerPage, browser }) => {
    await openBoard(ownerPage, board)
    await openRow(ownerPage, title)
    if (board === 'TNavigazioneIndirizzi') {
      await fillAddress(ownerPage)
    }
    if (board === 'TNavigazioneIndirizziErrori') {
      await addFixedAddress(ownerPage)
    }
    if (board === 'TNavigazioneD') {
      await scrollSheetBody(ownerPage, 'dialog .overflow-y-auto')
    }

    await expectSheetScreenToOverlay(
      { page: ownerPage, browser },
      board,
      async (mockup) => {
        await writeDifferences(mockup)
        await writeDescriptions(mockup)
        await relayoutSelects(mockup)
        // The board opens Note's body at its proposal (state `s`); its static
        // frame drops the ref that scrolls it.
        if (board === 'TNavigazioneD') {
          await scrollSheetBody(mockup, '.ph aside.dr .db')
        }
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

/**
 * Held by the test that saves the draft and the ones axe reads: the first
 * save enables Pubblica on every open page, and axe read it mid fade-in.
 */
const DRAFT_LOCK = { lock: 'site-settings-draft' }

test(
  'the handle shows it can be dragged and moves with the keyboard',
  DRAFT_LOCK,
  async ({ ownerPage }) => {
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
  },
)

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
  test(
    `no accessibility violation with ${title} open`,
    DRAFT_LOCK,
    async ({ ownerPage }) => {
      await openScreen(ownerPage)
      await openRow(ownerPage, title)
      // A panel still fading in reads as low contrast.
      await waitForStillness(ownerPage)

      const { violations } = await new AxeBuilder({ page: ownerPage }).analyze()

      expect(violations.map(({ id }) => id)).toEqual([])
    },
  )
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
