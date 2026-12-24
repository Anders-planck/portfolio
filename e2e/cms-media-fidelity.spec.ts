import { expect, type Page } from '@playwright/test'

import {
  type StubbedMutation,
  stubConvexQueriesByArgs,
} from './cms-content-stub'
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
  'pannello-comanda fr':
    'Le panneau de Comanda avec la liste des commandes et le détail ouvert à droite.',
  'pannello-comanda de':
    'Das Panel von Comanda mit der Bestellliste und dem rechts geöffneten Detail.',
  'og-review-agenti fr':
    'Couverture de la note sur la revue du code écrit par des agents.',
  'og-review-agenti de':
    'Titelbild der Notiz über das Review von Code, den Agenten geschrieben haben.',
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

/** Media-4: bussola's use is in a publish set for 23 January at 10:00. */
const SCHEDULED_MEDIA = MEDIA.map((entry) =>
  entry.mediaId === 'bussola-chat'
    ? {
        ...entry,
        usages: entry.usages.map((usage) => ({
          ...usage,
          state: 'scheduled',
          scheduledAt: new Date(2027, 0, 23, 10, 0).getTime(),
        })),
      }
    : entry,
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

/** The panel's picture and where the image is used, from the real data. */
async function writePanel(mockup: Page, state: number) {
  // A note names its field, not a project's chapter.
  const usage = {
    0: ['capitolo AI · bozza', 'testo IT · bozza'],
    1: ['Problema · pubblicato', 'testo IT · pubblicato'],
    4: [
      'capitolo AI · esce il 23 gennaio alle 10:00',
      'testo IT · esce il 23 gennaio alle 10:00',
    ],
  }[state]
  await writeBoardTexts(mockup, [
    ...(usage === undefined ? [] : [usage as [string, string]]),
    // The owner's sentence for the AI box (decisioni-0-2c, point 4): an alt
    // goes online when saved. The boards keep the old one until redrawn.
    [
      'Ogni modifica resta in bozza finché non pubblichi.',
      'Un alt salvato va subito online.',
    ],
  ])
  const picture = MEDIA[PANEL_ROWS[state] ?? 0]?.preview.src ?? ''
  await mockup.evaluate((src) => {
    const preview = document.querySelector<HTMLElement>(
      '.dr .db > :first-child',
    )
    if (preview === null) {
      throw new Error('the board has no panel picture')
    }
    preview.innerHTML = `<img src="${src}" alt="" style="width:100%;height:100%;object-fit:contain">`
    preview.style.cssText += ';flex-shrink:0;overflow:hidden;background:#f1f1f1'
  }, picture)
}

/** The row each panel state opens; the Elimina boards delete the fifth. */
const PANEL_ROWS: Readonly<Record<number, number>> = { 0: 0, 1: 2, 2: 4, 4: 0 }
const DELETED_ROW = 4

/** What «Elimina il file» answers on the Elimina boards: 4 fails, 5 finds it used. */
const DELETE_ANSWERS: Readonly<Record<number, StubbedMutation>> = {
  4: { fails: true },
  5: { returns: { kind: 'in-use', places: 1 } },
}

/**
 * The phone panels whose sheet starts inside a pixel. The sheet sits at the
 * bottom of the window, so a panel whose height has a fraction (lines of
 * 16.8px, 17.4px) puts its top on one: the same fraction on both pages, but
 * the app's sheet is a top-layer `dialog` and the board's an `aside` in a
 * fixed `div`, and Chrome rounds the two edges apart. Only these, after
 * checking that both tops are the same: the same margin under the last line,
 * on both, puts the top on a whole pixel, so what is compared is the drawing.
 */
const SHEETS_OFF_PIXEL = new Set(['TMediaD-0', 'TMediaLimite-0'])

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
  { board: 'Media', states: [-1, 0, 1, 2, 4] },
  { board: 'TMedia', states: [-1] },
  { board: 'TMediaD', states: [0, 1, 2, 4] },
  { board: 'MediaElimina', states: [3, 4, 5] },
  { board: 'TMediaElimina', states: [3, 4, 5] },
  { board: 'MediaLimite', states: [0] },
  { board: 'TMediaLimite', states: [0] },
]

/** The Italian alt MediaLimite writes: 301 characters, one over the limit. */
const TOO_LONG_ALT =
  'Schermata di Bussola: a sinistra la chat con l’assistente, che risponde a una domanda sul regolamento della scuola e cita i documenti da cui la prende; a destra l’elenco dei documenti caricati, ognuno con il suo stato di lettura; in alto c’è la ricerca, il nome della scuola e il pulsante per aprirla.'

async function openState(page: Page, board: string, state: number) {
  const isDelete = board.includes('Elimina')
  const answer = isDelete ? DELETE_ANSWERS[state] : undefined
  await stubConvexQueriesByArgs(
    page,
    state === 4 && !isDelete
      ? {
          ...MEDIA_DATA,
          'media:listMedia': {
            ...MEDIA_DATA['media:listMedia'],
            media: SCHEDULED_MEDIA,
          },
        }
      : MEDIA_DATA,
    answer === undefined ? {} : { 'media:deleteMedia': answer },
  )
  await openForBoard(page, board, '/cms/media')
  const rows = page
    .getByRole('list', { name: 'Media caricati' })
    .getByRole('button')
  await rows.first().waitFor()
  if (state !== -1) {
    await rows.nth(isDelete ? DELETED_ROW : (PANEL_ROWS[state] ?? 0)).click()
    await page.getByRole('button', { name: 'Descrivi l’immagine' }).waitFor()
  }
  if (board.includes('MediaLimite')) {
    const italian = page.getByRole('textbox', { name: 'Alt · Italiano' })
    await italian.fill(TOO_LONG_ALT)
    await italian.blur()
  }
  if (isDelete) {
    await page.getByRole('button', { name: 'Elimina', exact: true }).click()
    const confirm = page.getByRole('button', { name: 'Elimina il file' })
    if (answer !== undefined) {
      await confirm.click()
      await page.getByRole('dialog').getByRole('alert').waitFor()
    }
    await confirm.waitFor()
  } else if (state !== -1) {
    // Opening focuses a button; the board shows none focused.
    await page.evaluate(() => {
      ;(document.activeElement as HTMLElement | null)?.blur()
      window.scrollTo(0, 0)
    })
  }
  await page.mouse.move(0, 0)
}

/**
 * States the app cannot match without UI written into the board: open until
 * the owner decides (launch-report-0-2c.md, open items).
 */
const OPEN_STATES = new Map([
  [
    'TMediaD-1',
    '0.009%: the app’s dialog scrolls and Chrome puts its content on whole pixels; the board’s aside does not scroll (overflow:visible on the dialog gives 0.008%)',
  ],
  [
    'TMediaElimina-3',
    'the board dims the page twice (the sheet’s veil and the dialog’s) and hides the sheet; the app dims it once',
  ],
  ['TMediaElimina-4', '71.3%: the double veil of TMediaElimina-3'],
  ['TMediaElimina-5', '69.6%: the double veil of TMediaElimina-3'],
  [
    'MediaLimite-0',
    'the board draws the panel before 0-2c: no guide line, the old AI texts, no counts',
  ],
  [
    'TMediaLimite-0',
    'the board draws the panel before 0-2c: no guide line, the old AI texts, no counts',
  ],
])

for (const { board, states } of SCREENS) {
  for (const state of states) {
    test(`Media matches ${board}, state ${String(state)}`, async ({
      ownerPage,
      browser,
    }) => {
      const reason = OPEN_STATES.get(`${board}-${String(state)}`)
      test.fixme(reason !== undefined, reason)
      await openState(ownerPage, board, state)
      const hasPanel = state !== -1 && !board.includes('Elimina')

      const prepare = async (mockup: Page) => {
        if (!board.startsWith('TMediaD')) {
          await writeRows(mockup)
        }
        if (hasPanel) {
          await writePanel(mockup, state)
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
