import { expect, type Page } from '@playwright/test'

import { stubConvexQueriesByArgs } from './cms-content-stub'
import { test } from './cms-test'
import { SHEET_LAUNCH_ARGS, toBoardWindow } from './fit-height'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'

test.use({ launchOptions: { args: SHEET_LAUNCH_ARGS } })

/**
 * Media against its boards. The data is the boards' own; each rewrite or
 * addition to a board is a real value or feature the board does not show.
 */

const LOCALES = ['it', 'en', 'fr', 'de']

/** A picture of the board's colour: both pages show these same images. */
function toPicture(background: string, width: number, height: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}"><rect width="100%" height="100%" fill="${background}"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/** The assistant's mark, for the board that has no box to take it from. */
const SPARKLE =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z"/></svg>'

/** The alts the board writes, by image and locale. */
const BOARD_ALTS: Readonly<Record<string, string | undefined>> = {
  'pannello-comanda it':
    'Il pannello di Comanda con la lista degli ordini e il dettaglio aperto a destra.',
  'pannello-comanda en':
    'Comanda’s panel with the order list and the detail open on the right.',
  'og-review-agenti it':
    'Copertina della nota sulle review del codice scritto dagli agenti.',
  'og-review-agenti en':
    'Cover of the note on reviewing code written by agents.',
}

/** Name, colour, kilobytes, pixels, the one that uses it, and its alts. */
const IMAGES = [
  ['bussola-chat', '#e2e2e2', 412, [1440, 900], 'note', 'bussola', []],
  ['comande-cucina', '#ffc6a0', 286, [1440, 900], 'note', 'ordini', LOCALES],
  ['pannello-comanda', '#b9d6ff', 301, [1440, 900], 'note', 'comanda', LOCALES],
  ['og-home', '#1c1c1c', 94, [1200, 630], 'siteSettings', 'main', LOCALES],
  ['og-review-agenti', '#a9e3d4', 88, [1200, 630], null, '', LOCALES],
] as const

const MEDIA = IMAGES.map(
  ([name, color, kilobytes, [width, height], collection, key, alts]) => ({
    mediaId: name,
    fileName: `${name}.png`,
    mime: 'image/png',
    kind: 'image',
    bytes: kilobytes * 1000,
    widthPx: width,
    heightPx: height,
    uploadedAt: 0,
    url: `/media/${name}.png`,
    preview: { src: toPicture(color, width, height), srcSet: null },
    alts: alts.map((locale) => ({
      locale,
      alt: BOARD_ALTS[`${name} ${locale}`] ?? 'Testo',
      reviewState:
        name === 'pannello-comanda' && locale === 'en'
          ? 'to-review'
          : 'reviewed',
    })),
    missingAltLocales: alts.length === 0 ? LOCALES : [],
    usages:
      collection === null
        ? []
        : [
            {
              collection,
              key,
              field: collection === 'note' ? 'body' : 'seo.home.ogMediaId',
              title:
                collection === 'note'
                  ? key.replace(/^./, (first) => first.toUpperCase())
                  : null,
              locale: 'it',
              state: name === 'pannello-comanda' ? 'live' : 'draft',
            },
          ],
  }),
)

const MEDIA_DATA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
  'media:listMedia': {
    isStorageConfigured: true,
    hasImageVariants: true,
    limits: {
      acceptedMimes: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf',
      ],
      maxBytes: 10 * 1024 * 1024,
      maxAltLength: 300,
    },
    media: MEDIA,
  },
  'ai:getStatus': { isConfigured: true, spentUsd: 0, budgetUsd: 10 },
  'ai:listSuggestions': () => [],
}

/** The rows' second lines and states, from the real usages and alts. */
async function writeRows(mockup: Page) {
  await writeBoardTexts(mockup, [
    ['Manca: italiano', 'Manca: IT, EN, FR, DE'],
    // A note names its field, not a project's chapter: projects hold no image.
    ['Bussola · capitolo AI', 'Bussola · testo'],
    ['Ordini da QR · Architettura', 'Ordini · testo'],
    ['Comanda · Problema', 'Comanda · testo'],
  ])
  await mockup.evaluate(
    (pictures) => {
      document.querySelectorAll<HTMLElement>('.th').forEach((thumb, index) => {
        thumb.innerHTML = `<img src="${pictures[index] ?? ''}" alt="" style="width:100%;height:100%;object-fit:cover">`
        thumb.style.overflow = 'hidden'
        // The placeholder's colour is the board's stand-in for a picture.
        thumb.style.background = 'none'
      })
    },
    MEDIA.map((entry) => entry.preview.src),
  )
}

/**
 * What the panel says beyond the board: the guidance line of the old editor,
 * the assistant's footnote, the assistant of the other three languages, and
 * on the second image the parts its sample leaves out (the French and German
 * alts, the note's code).
 */
async function writePanel(mockup: Page, state: number) {
  // The board's three sample panels: the first image, the third, the fifth.
  const entry = MEDIA[PANEL_ROWS[state] ?? 0]
  if (state !== 2) {
    await writeBoardTexts(mockup, [
      state === 0
        ? ['capitolo AI · bozza', 'testo IT · bozza']
        : ['Problema · pubblicato', 'testo IT · pubblicato'],
    ])
  }
  await mockup.evaluate(
    ({ picture, mediaId, isSecond, SPARKLE }) => {
      const find = (selector: string, root: ParentNode = document) => {
        const found = root.querySelector<HTMLElement>(selector)
        if (found === null) {
          throw new Error(`the board has no ${selector}`)
        }
        return found
      }
      const body = find('.dr .db')
      const preview = find(':scope > :first-child', body)
      const stackOf = (element: Element) => element.closest('.stack') ?? element
      preview.innerHTML = `<img src="${picture}" alt="" style="width:100%;height:100%;object-fit:contain">`
      preview.style.cssText +=
        ';flex-shrink:0;overflow:hidden;background:#f1f1f1'
      const add = (where: Element, position: InsertPosition, html: string) => {
        where.insertAdjacentHTML(position, html)
      }
      const italian = stackOf(find('label.f', body))
      const small = (text: string) => `<p class="k">${text}</p>`
      add(
        italian,
        'beforebegin',
        small('Descrivi cosa mostra l’immagine, senza numeri.'),
      )
      const sparkle =
        document.querySelector('.dr .grey svg')?.outerHTML ?? SPARKLE
      // The second image's board draws no assistant box: the first one's words.
      if (isSecond) {
        add(
          italian,
          'afterend',
          `<section class="grey" style="gap:10px"><div class="spl"><span style="display:flex;gap:8px;align-items:center;font-weight:600">${sparkle}Assistente AI</span><span class="k">propone · decidi tu</span></div>${small('Guarda l’immagine e propone un testo. Non aggiunge numeri.')}<button class="btn" style="background:#fff;align-self:flex-start">${sparkle.replace('width="18" height="18"', 'width="16" height="16"')}Descrivi l’immagine</button></section>`,
        )
      }
      // The line about what the model is sent, in the board's own box.
      add(
        find('.grey', body),
        'beforeend',
        small(
          'Non aggiunge numeri: se servono, li prende dalle Fonti. Ogni modifica resta in bozza finché non pubblichi.',
        ),
      )
      if (isSecond) {
        const usages = stackOf(find('.lb', body))
        for (const name of ['Français', 'Deutsch']) {
          add(
            usages,
            'beforebegin',
            `<label class="f"><span class="spl">Alt · ${name}<span class="pill ok">Completo</span></span><textarea class="in" rows="2">Testo</textarea></label>`,
          )
        }
        add(
          usages,
          'afterend',
          `<div class="stack" style="gap:8px"><span class="lb">Per inserirla in una nota</span><code class="in mono wrap" style="background:#f1f1f1">::figure[didascalia]{media="${mediaId}"}</code></div>`,
        )
        add(
          find('.dr a.btn'),
          'beforebegin',
          '<button class="btn">Copia il codice</button>',
        )
      }
      add(
        stackOf(find('.lb', body)),
        'beforebegin',
        '<button class="btn" style="align-self:flex-start">Assistente AI per le altre lingue</button>',
      )
    },
    {
      picture: entry?.preview.src ?? '',
      mediaId: entry?.mediaId ?? '',
      isSecond: state !== 0,
      SPARKLE,
    },
  )
}

/** The row each panel state opens; 3 asks to delete the fifth. */
const PANEL_ROWS: Readonly<Record<number, number>> = { 0: 0, 1: 2, 2: 4, 3: 4 }

/**
 * The phone panels whose sheet starts inside a pixel. The sheet sits at the
 * bottom of the window, so a panel whose height has a fraction (lines of
 * 16.8px, 17.4px) puts its top on one: the same fraction on both pages, but
 * the app's sheet is a top-layer `dialog` and the board's an `aside` in a
 * fixed `div`, and Chrome rounds the two edges apart. Only these, after
 * checking that both tops are the same: the same margin under the last line,
 * on both, puts the top on a whole pixel, so what is compared is the drawing.
 */
const SHEETS_OFF_PIXEL = new Set(['TMediaD-0', 'TMediaD-1', 'TMediaLimite-0'])

/** The top of the open panel's sheet: the app's dialog, the board's aside. */
function readSheetTop(target: Page) {
  return target.evaluate(() => {
    const sheet = document.querySelector('h2')?.closest('dialog, aside')
    if (!sheet) {
      throw new Error('no panel is open')
    }
    return sheet.getBoundingClientRect().top
  })
}

async function alignSheetToPixel(target: Page, margin: number) {
  await target.evaluate((marginPx) => {
    const note = [...document.querySelectorAll('p')].find((paragraph) =>
      paragraph.textContent.startsWith('Sostituisci tiene'),
    )
    if (note === undefined) {
      throw new Error('the panel has no file note')
    }
    note.style.marginBottom = `${String(marginPx)}px`
  }, margin)
}

/** 1:1 pictures of the sheet's top edge, where the rounding differs. */
async function saveSheetEdge(target: Page, name: string) {
  const top = Math.floor(await readSheetTop(target))
  await target.screenshot({
    path: test.info().outputPath(`${name}.png`),
    clip: {
      ...Object.fromEntries([
        ['x', 0],
        ['y', top - 8],
      ]),
      width: 390,
      height: 120,
    } as { x: number; y: number; width: number; height: number },
  })
}

const SCREENS = [
  { board: 'Media', states: [-1, 0, 1, 2] },
  { board: 'TMedia', states: [-1] },
  { board: 'TMediaD', states: [0, 1, 2] },
  { board: 'MediaElimina', states: [3] },
  { board: 'TMediaElimina', states: [3] },
  { board: 'MediaLimite', states: [0] },
  { board: 'TMediaLimite', states: [0] },
]

/** The Italian alt MediaLimite writes: 301 characters, one over the limit. */
const TOO_LONG_ALT =
  'Schermata di Bussola: a sinistra la chat con l’assistente, che risponde a una domanda sul regolamento della scuola e cita i documenti da cui la prende; a destra l’elenco dei documenti caricati, ognuno con il suo stato di lettura; in alto c’è la ricerca, il nome della scuola e il pulsante per aprirla.'

async function openState(page: Page, board: string, state: number) {
  await stubConvexQueriesByArgs(page, MEDIA_DATA)
  await openForBoard(page, board, '/cms/media')
  const rows = page
    .getByRole('list', { name: 'Media caricati' })
    .getByRole('button')
  await rows.first().waitFor()
  if (state !== -1) {
    await rows.nth(PANEL_ROWS[state] ?? 0).click()
    await page.getByRole('button', { name: 'Descrivi l’immagine' }).waitFor()
  }
  if (board.includes('MediaLimite')) {
    const italian = page.getByRole('textbox', { name: 'Alt · Italiano' })
    await italian.fill(TOO_LONG_ALT)
    await italian.blur()
  }
  if (state === 3) {
    await page.getByRole('button', { name: 'Elimina', exact: true }).click()
    await page.getByRole('button', { name: 'Elimina il file' }).waitFor()
  } else if (state !== -1) {
    // Opening focuses a button; the board shows none focused.
    await page.evaluate(() => {
      ;(document.activeElement as HTMLElement | null)?.blur()
      window.scrollTo(0, 0)
    })
  }
  await page.mouse.move(0, 0)
}

for (const { board, states } of SCREENS) {
  for (const state of states) {
    test(`Media matches ${board}, state ${String(state)}`, async ({
      ownerPage,
      browser,
    }) => {
      await openState(ownerPage, board, state)
      const hasPanel = state !== -1 && state !== 3

      const prepare = async (mockup: Page) => {
        if (!board.startsWith('TMediaD')) {
          await writeRows(mockup)
        }
        if (state === 3) {
          // The phone board veils the page twice: once is the sheet's.
          await mockup.addStyleTag({
            content: '.sheet:has(> .dlg) { background: none }',
          })
        }
        if (hasPanel) {
          await writePanel(mockup, state)
          // Wanted difference: under an alt with text, its count (the model of
          // «Errori nei campi»), which the Media boards predate.
          await mockup.evaluate(() => {
            for (const text of document.querySelectorAll<HTMLTextAreaElement>(
              '.dr textarea',
            )) {
              const { length } = text.value
              if (length > 0 && length <= 300) {
                text.insertAdjacentHTML(
                  'afterend',
                  `<small>${String(length)} di 300 caratteri</small>`,
                )
              }
            }
          })
        }
        if (board === 'TMediaLimite') {
          // Wanted difference: the field is as tall as its text, as the
          // computer board draws it; the phone board leaves a seventh, empty
          // line under the six the text takes.
          await mockup.evaluate(() => {
            const field = document.querySelector('.dr textarea')
            if (field instanceof HTMLTextAreaElement) {
              field.rows = 6
            }
          })
        }
        // The second and third panels' board forgets to mark their row.
        if (board === 'Media' && (state === 1 || state === 2)) {
          await mockup.evaluate((row) => {
            document
              .querySelectorAll('.list > .row, .list > button')
              [row]?.classList.add('on')
          }, PANEL_ROWS[state] ?? 0)
        }
      }
      const height = await toBoardWindow(ownerPage, {
        browser,
        board,
        state,
        prepare,
      })

      const label = `${board}-${String(state)}`
      const isOffPixel = SHEETS_OFF_PIXEL.has(label)
      const liveTop = isOffPixel ? await readSheetTop(ownerPage) : 0
      const margin = liveTop - Math.floor(liveTop)
      if (isOffPixel) {
        await saveSheetEdge(ownerPage, `${label}-live-before`)
        await alignSheetToPixel(ownerPage, margin)
        await saveSheetEdge(ownerPage, `${label}-live-after`)
      }

      await expectToOverlayCmsBoard({
        page: ownerPage,
        browser,
        board,
        label,
        state: Object.fromEntries([['i', state]]),
        prepare: async (mockup) => {
          const width = mockup.viewportSize()?.width ?? 0
          await mockup.setViewportSize({ width, height })
          await prepare(mockup)
          if (isOffPixel) {
            expect(
              Math.abs((await readSheetTop(mockup)) - liveTop),
            ).toBeLessThanOrEqual(0.01)
            await saveSheetEdge(mockup, `${label}-board-before`)
            await alignSheetToPixel(mockup, margin)
            await saveSheetEdge(mockup, `${label}-board-after`)
          }
        },
      })
    })
  }
}
