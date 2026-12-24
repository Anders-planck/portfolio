import type { Page } from '@playwright/test'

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

/**
 * The lines the long alt takes in the app, whose field grows with its text
 * (`field-sizing: content`); the board sizes the same field with `rows`, one
 * too many on the phone (7 for 6 lines). The count is read from the text.
 */
function readAltLines(page: Page) {
  return page
    .getByRole('textbox', { name: 'Alt · Italiano' })
    .evaluate((field) => {
      const style = getComputedStyle(field)
      const text =
        field.clientHeight -
        Number.parseFloat(style.paddingTop) -
        Number.parseFloat(style.paddingBottom)
      return Math.round(text / Number.parseFloat(style.lineHeight))
    })
}

async function writeAltRows(mockup: Page, rows: number) {
  await mockup.evaluate((count) => {
    const field = document.querySelector('textarea[aria-invalid="true"]')
    if (field === null) {
      throw new Error('the board has no alt over the limit')
    }
    field.setAttribute('rows', String(count))
  }, rows)
}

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

for (const { board, states } of SCREENS) {
  for (const state of states) {
    test(`Media matches ${board}, state ${String(state)}`, async ({
      ownerPage,
      browser,
    }) => {
      await openState(ownerPage, board, state)
      const hasPanel = state !== -1 && !board.includes('Elimina')

      const altLines = board.includes('MediaLimite')
        ? await readAltLines(ownerPage)
        : undefined
      const prepare = async (mockup: Page) => {
        if (altLines !== undefined) {
          await writeAltRows(mockup, altLines)
        }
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
        },
      })
    })
  }
}
