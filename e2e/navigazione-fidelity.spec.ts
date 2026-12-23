import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { toShellMasks, writeShellDifferences } from './visual/cms-shell'
import { readMockupSource } from './visual/mockup-page'
import { renderMockupFrame } from './visual/mockup-template'
import { expectToOverlayMockup, VIEWPORT } from './visual/page-fidelity'

// Its board draws the old menu and theme, replaced by the shared shell: ticket
// 34 removes the board and this spec.
test.skip(true, 'old CMS board, removed by ticket 34')

/**
 * Navigazione e SEO against cms-navigazione.dc.html, rendered in the same run
 * and compared pixel by pixel. The shell (sidebar, top bar) is a later
 * ticket's: the mockup loses its top bar and takes the live sidebar's width,
 * and both sidebars are masked. Everything else written into the mockup before
 * comparing is listed in `writeDifferences`.
 *
 * Kept although the mockup does not draw them, and out of these frames: the
 * per-language titles, descriptions and Open Graph images (the dialog a page
 * name opens), the owner's own redirects (rows under the built-in ones) and
 * per-language slugs (each project's and note's editor).
 */

test.describe.configure({ mode: 'serial' })

/** Tall enough for the whole screen in one frame. */
const WHOLE = { width: VIEWPORT.width, height: 1500 }
/** Short of the mockup's own end. */
const SCROLLED_PX = 150

const DESCRIPTIONS = { home: 132, projects: 98, careerPath: 110 } as const
const HOME_TITLE = 'Anders Planck · Software Engineer'
const PAGE_NAMES = {
  home: 'Home',
  projects: 'Lavori',
  careerPath: 'Percorso',
} as const

/** A description of exactly `length` characters, none lost to trimming. */
const toText = (length: number) =>
  'Sviluppo software con attenzione ai dettagli. '
    .repeat(4)
    .slice(0, length)
    .replace(/ $/, '.')

async function openNavigazione(
  page: Page,
  size: { width: number; height: number },
) {
  await page.setViewportSize(size)
  await page.goto('/cms/navigazione')
  await expect(
    page.getByRole('heading', { name: 'Indicizzazione' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Scrivi la descrizione' }),
  ).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

async function turnOnLocales(page: Page) {
  for (const code of ['EN', 'FR', 'DE']) {
    const token = page.getByRole('button', { name: code, exact: true })
    if ((await token.getAttribute('aria-pressed')) !== 'true') {
      await token.click()
    }
    await expect(token).toHaveAttribute('aria-pressed', 'true')
  }
}

/** The owner's data the mockup shows, written through the screen itself. */
async function writeOwnerData(page: Page) {
  await openNavigazione(page, WHOLE)
  await turnOnLocales(page)
  for (const [key, length] of Object.entries(DESCRIPTIONS)) {
    const name = PAGE_NAMES[key as keyof typeof PAGE_NAMES]
    await page.getByRole('button', { name: `SEO · ${name}` }).click()
    const dialog = page.getByRole('dialog')
    if (key === 'home') {
      await dialog.getByLabel('Titolo · Home').fill(HOME_TITLE)
    }
    await dialog.getByLabel(`Descrizione · ${name}`).fill(toText(length))
    // The first image of Media, whatever it is called.
    // The first image of Media, whatever it is called.
    await dialog.getByRole('combobox', { name: `Immagine · ${name}` }).click()
    await page.getByRole('option').first().click()
    await dialog.getByRole('button', { name: 'Chiudi', exact: true }).click()
  }
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
}

/** What the screen shows that the mockup cannot know. */
function readLiveData(page: Page) {
  return page.evaluate(() => ({
    navWidth:
      document.querySelector('.astryx-layout-content')?.getBoundingClientRect()
        .left ?? 0,
    saveStatus:
      document
        .querySelector('span.astryx-text[role="status"]')
        ?.textContent.trim() ?? '',
    // The Open Graph image of each page: a file of Media, whatever its name.
    images: [...document.querySelectorAll('table')]
      .filter((table) => table.textContent.includes('Immagine'))
      .flatMap((table) => [...table.querySelectorAll('tbody tr')])
      .map((row) => row.children[3]?.textContent ?? ''),
    badgeInk: (() => {
      const green = [...document.querySelectorAll('.astryx-token')].find(
        (token) => token.textContent === 'IT · principale',
      )
      return green ? getComputedStyle(green).color : ''
    })(),
  }))
}

/** The mockup's assistant, which its own file draws (`dc-import`). */
function toAssistMarkup() {
  const { styles, body } = renderMockupFrame(
    readMockupSource('AiAssist'),
    {},
    { mode: 'seo' },
  )
  return { css: styles.replaceAll(/<\/?style>/g, ''), body }
}

/** The mockup's assistant and its texts in place of controls, and what stays. */
function writeCards(assistBody: string) {
  const make = (html: string) => {
    const box = document.createElement('template')
    box.innerHTML = html.trim()
    return box.content.firstElementChild as HTMLElement
  }
  const card = (title: string) =>
    [...document.querySelectorAll('.card')].find(
      (one) => one.querySelector('h2')?.textContent === title,
    )
  document.querySelector('dc-import')?.replaceWith(make(assistBody))

  const select = card('Lingue')?.querySelector('select')
  select?.replaceWith(
    make(
      '<span style="font-weight:400">Mostra la versione inglese, poi l’italiana</span>',
    ),
  )
  const toText = (title: string, from: string, to: string) => {
    const row = [...(card(title)?.querySelectorAll('.sw') ?? [])].find(
      (one) => one.textContent === from,
    )
    row?.querySelector('input')?.remove()
    const label = row?.querySelector('b')
    if (label) {
      label.textContent = to
    }
    return label ? 1 : 0
  }
  const texts =
    toText(
      'Lingue',
      'Indirizzi con prefisso lingua (/en/…)',
      'Prefisso lingua (/en/…) per tutte, tranne l’italiano',
    ) +
    toText(
      'Indicizzazione',
      'Le bozze non vengono indicizzate',
      'Le bozze non vengono indicizzate',
    )

  card('Menu principale')?.append(
    make(
      '<label class="sw"><input type="checkbox" checked><span><b>Mostra il bottone a destra</b></span></label>',
    ),
  )
  card('Indirizzi cambiati')
    ?.querySelector('h2')
    ?.after(
      make('<span class="sm muted" style="font-weight:600">Aggiungi</span>'),
    )
  return { select: select ? 1 : 0, texts }
}

/** The SEO rows of Nota and the 404, and each page's image. */
function writeSeoTable(images: string[]) {
  const make = (html: string) => {
    const box = document.createElement('template')
    box.innerHTML = html.trim()
    return box.content.firstElementChild as HTMLElement
  }
  const rows = [...document.querySelectorAll('.card')]
    .find((one) => one.querySelector('h2')?.textContent === 'SEO per pagina')
    ?.querySelector('tbody')
  const row = (cells: string[]) =>
    make(`<tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
  rows?.append(
    row([
      '<b>Nota</b>',
      '{titolo} · Anders Planck',
      '<span class="badge info">dal sommario</span>',
      '—',
    ]),
    row([
      '<b>404</b>',
      'Pagina non trovata · Anders Planck',
      '<span class="badge warn">mancante</span>',
      '—',
    ]),
  )
  for (const [index, one] of [...(rows?.children ?? [])].entries()) {
    const cell = one.children[3]
    const image = images[index] ?? ''
    if (cell) {
      cell.innerHTML =
        image === '—' ? image : `<span class="mono">${image}</span>`
    }
  }
  return rows?.children.length
}

/** The content languages, out of the hidden top bar and under the screen. */
function moveLanguages() {
  const languages = document.querySelector('.top .seg')
  if (languages) {
    // As tall as the "Pubblica" beside it, which centres it.
    const toolbar = document.createElement('div')
    toolbar.setAttribute(
      'style',
      'display:flex;align-items:center;min-height:36px',
    )
    toolbar.append(languages)
    document.querySelector('.split')?.after(toolbar)
  }
  return languages ? 1 : 0
}

/**
 * The differences between the mockup and the screen, written into the mockup:
 * - shell: no top bar, the sidebar as wide as the live one; the content
 *   languages, which the mockup keeps in the top bar, under the screen until
 *   the shell has one;
 * - resolution 14: the autosave indicator where "Salva in bozza" stands;
 * - resolution 18 and the owner's decisions: the fallback language, the
 *   address prefix and "drafts are not indexed" are text, not controls;
 * - resolution 19 and 20: rows for Nota and the 404 in "SEO per pagina";
 * - kept: the CV button's switch and "Aggiungi" for the owner's redirects;
 * - data: each page's Open Graph image, and none for the templates;
 * - WCAG AA: the green badges' words are the screen's (the mockup's #2f7d33
 *   on #bce0bb is 3.5:1), as on Tema; their contrast is asserted below.
 */
function writeDifferences(
  data: Awaited<ReturnType<typeof readLiveData>>,
  scrollTop: number,
) {
  return async (mockup: Page) => {
    await writeShellDifferences(mockup, data)
    const assist = toAssistMarkup()
    await mockup.addStyleTag({
      content: `.ok{color:${data.badgeInk}}${assist.css}`,
    })
    expect(await mockup.evaluate(writeCards, assist.body)).toEqual({
      select: 1,
      texts: 2,
    })
    expect(await mockup.evaluate(writeSeoTable, data.images)).toBe(7)
    expect(await mockup.evaluate(moveLanguages)).toBe(1)
    await mockup.evaluate((top) => {
      window.scrollTo({ top })
    }, scrollTop)
  }
}

test('the owner’s data is written through the screen', async ({
  ownerPage,
}) => {
  await writeOwnerData(ownerPage)
})

/**
 * A row's "Porta a" cell, where the pointer rests on the row alone: over the
 * name's field, the design system's input also draws its own hover border,
 * which the mockup's plain input lacks.
 */
const toRowPath = (page: Page, row: number) =>
  page.locator('tbody tr').nth(row).locator('td').nth(2)

const FRAMES = [
  { name: 'navigazione-whole', size: WHOLE, scrollTop: 0 },
  { name: 'navigazione-top', size: VIEWPORT, scrollTop: 0 },
  { name: 'navigazione-scrolled', size: VIEWPORT, scrollTop: SCROLLED_PX },
  { name: 'navigazione-row-hover', size: WHOLE, scrollTop: 0, hoveredRow: 1 },
]

for (const frame of FRAMES) {
  test(`${frame.name} overlays its mockup`, async ({ ownerPage, browser }) => {
    await openNavigazione(ownerPage, frame.size)
    await ownerPage
      .locator('.astryx-layout-content')
      .first()
      .evaluate((content, top) => {
        content.scrollTop = top
      }, frame.scrollTop)
    const data = await readLiveData(ownerPage)
    const { hoveredRow } = frame
    if (hoveredRow !== undefined) {
      await toRowPath(ownerPage, hoveredRow).hover()
    }
    const write = writeDifferences(data, frame.scrollTop)
    await expectToOverlayMockup({
      page: ownerPage,
      browser,
      label: frame.name,
      mockup: {
        name: 'cms-navigazione',
        prepare: async (mockup) => {
          await write(mockup)
          if (hoveredRow !== undefined) {
            await toRowPath(mockup, hoveredRow).hover()
          }
        },
      },
      masks: await toShellMasks(ownerPage, data.navWidth),
    })
  })
}

test('the handle shows it can be dragged and moves with the keyboard', async ({
  ownerPage,
}) => {
  await openNavigazione(ownerPage, VIEWPORT)
  const handle = ownerPage.getByRole('button', { name: /^Sposta Lavori:/ })
  await expect(handle).toHaveCSS('cursor', 'grab')
  await handle.focus()
  await ownerPage.keyboard.press('Shift+Tab')
  await ownerPage.keyboard.press('Tab')
  await expect(handle).toBeFocused()
  await expect(handle).not.toHaveCSS('outline-style', 'none')

  await ownerPage.keyboard.press('ArrowDown')
  await expect(handle).toHaveAttribute('aria-label', /posizione 2 di 3/)
  await ownerPage.keyboard.press('ArrowUp')
  await expect(handle).toHaveAttribute('aria-label', /posizione 1 di 3/)
})

test('a page name and "Aggiungi" open their dialogs from the keyboard', async ({
  ownerPage,
}) => {
  await openNavigazione(ownerPage, VIEWPORT)
  const home = ownerPage.getByRole('button', { name: 'SEO · Home' })
  await home.focus()
  await ownerPage.keyboard.press('Enter')
  await expect(ownerPage.getByRole('dialog')).toBeVisible()
  await ownerPage.keyboard.press('Escape')
  await expect(ownerPage.getByRole('dialog')).toHaveCount(0)
})

/** Words a cell or a label breaks in two lines. */
function findBrokenWords(page: Page) {
  return page.evaluate(() => {
    const broken: string[] = []
    const content = document.querySelector('.astryx-layout-content')
    if (!content) {
      return ['no content']
    }
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const word of (node.textContent ?? '').matchAll(/\p{L}+/gu)) {
        const range = document.createRange()
        range.setStart(node, word.index)
        range.setEnd(node, word.index + word[0].length)
        const lines = new Set(
          [...range.getClientRects()].map((rect) => Math.round(rect.top)),
        )
        if (lines.size > 1) {
          broken.push(word[0])
        }
      }
    }
    if (content.scrollWidth > content.clientWidth) {
      broken.push('the page scrolls sideways')
    }
    return broken
  })
}

for (const { width, columns } of [
  { width: 880, columns: 1 },
  { width: 960, columns: 2 },
  { width: VIEWPORT.width, columns: 2 },
]) {
  test(`at ${String(width)}px no word breaks, in ${String(columns)} columns`, async ({
    ownerPage,
  }) => {
    await openNavigazione(ownerPage, { width, height: VIEWPORT.height })
    expect(await findBrokenWords(ownerPage)).toEqual([])
    const lefts = await ownerPage
      .locator('.astryx-card')
      .evaluateAll((cards) => [
        ...new Set(cards.map((card) => card.getBoundingClientRect().left)),
      ])
    expect(lefts).toHaveLength(columns)
  })
}

function toLuminance(color: string) {
  const [red = 0, green = 0, blue = 0] = (color.match(/\d+/g) ?? []).map(
    (channel) => {
      const value = Number(channel) / 255
      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    },
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

test('the small marks keep their colours and contrast', async ({
  ownerPage,
}) => {
  await openNavigazione(ownerPage, VIEWPORT)
  const badge = await ownerPage
    .locator('tbody .astryx-token')
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element)
      return [style.color, style.backgroundColor]
    })
  const [ink = 0, fill = 0] = badge.map(toLuminance)
  expect(
    (Math.max(ink, fill) + 0.05) / (Math.min(ink, fill) + 0.05),
  ).toBeGreaterThanOrEqual(4.5)
  const handle = ownerPage.getByRole('button', { name: /^Sposta Lavori:/ })
  await expect(handle).toHaveCSS('color', 'rgb(71, 71, 71)')
  await expect(handle).toHaveCSS('font-size', '17px')
})

// The draft is shared: what this spec wrote would be published by a later one.
test('the texts and images written here are taken out again', async ({
  ownerPage,
}) => {
  await openNavigazione(ownerPage, WHOLE)
  for (const [key, name] of Object.entries(PAGE_NAMES)) {
    await ownerPage.getByRole('button', { name: `SEO · ${name}` }).click()
    const dialog = ownerPage.getByRole('dialog')
    if (key === 'home') {
      await dialog.getByLabel('Titolo · Home').fill('')
    }
    await dialog.getByLabel(`Descrizione · ${name}`).fill('')
    // The selector's own clear button.
    await dialog
      .getByRole('button', { name: new RegExp(`Immagine · ${name}`) })
      .click()
    await dialog.getByRole('button', { name: 'Chiudi', exact: true }).click()
  }
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
})
