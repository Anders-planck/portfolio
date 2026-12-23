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

const IT =
  'Il pannello di Comanda con la lista degli ordini e il dettaglio aperto a destra.'
const EN =
  'Comanda’s panel with the order list and the detail open on the right.'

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
      alt:
        name === 'pannello-comanda' && locale === 'it'
          ? IT
          : name === 'pannello-comanda' && locale === 'en'
            ? EN
            : 'Testo',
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
  // The board's two sample panels: the first image and the third.
  const entry = MEDIA[state === 0 ? 0 : 2]
  await writeBoardTexts(mockup, [
    state === 0
      ? ['capitolo AI · bozza', 'testo IT · bozza']
      : ['Problema · pubblicato', 'testo IT · pubblicato'],
  ])
  await mockup.evaluate(
    ({ picture, isSecond, SPARKLE }) => {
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
          '<div class="stack" style="gap:8px"><span class="lb">Per inserirla in una nota</span><code class="in mono wrap" style="background:#f1f1f1">::figure[didascalia]{media="pannello-comanda"}</code></div>',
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
    { picture: entry?.preview.src ?? '', isSecond: state === 1, SPARKLE },
  )
}

/**
 * Not checked here, because it does not hold: the theme's 8px under the text
 * leaves no room for the count, which covers the end of the second line when
 * the text reaches it. Making room would draw the field 20px taller than the
 * board's.
 */

/**
 * The editor's count of the characters inside each alt field, which the board
 * does not draw: hidden from the comparison and checked in numbers, against the
 * board's small text (`.k`: 12px, #474747). The counter has a strip of its own
 * under the text, which the textarea clips, so the two never cross.
 */
async function expectCountersInsideTheirFields(page: Page) {
  const counters = page.locator('.astryx-text-area-counter')
  await expect(counters).not.toHaveCount(0)
  for (const counter of await counters.all()) {
    await expect(counter).toHaveCSS('position', 'absolute')
    await expect(counter).toHaveCSS('font-size', '12px')
    await expect(counter).toHaveCSS('color', 'rgb(71, 71, 71)')
    const gaps = await counter.evaluate((element) => {
      const field = element.parentElement
      if (!field) {
        throw new Error('the counter is not inside a text field')
      }
      const own = element.getBoundingClientRect()
      const box = field.getBoundingClientRect()
      const text = field.querySelector('textarea')?.getBoundingClientRect()
      if (!text) {
        throw new Error('the field has no textarea')
      }
      return {
        right: box.right - own.right,
        bottom: box.bottom - own.bottom,
        underText: own.top - text.bottom,
      }
    })
    expect(gaps.underText).toBeGreaterThanOrEqual(0)
    expect(gaps.right).toBeGreaterThan(0)
    expect(gaps.right).toBeLessThanOrEqual(16)
    expect(gaps.bottom).toBeGreaterThan(0)
    expect(gaps.bottom).toBeLessThanOrEqual(8)
  }
}

const SCREENS = [
  { board: 'Media', states: [-1, 0, 1] },
  { board: 'TMedia', states: [-1] },
  { board: 'TMediaD', states: [0, 1] },
]

async function openState(page: Page, board: string, state: number) {
  await stubConvexQueriesByArgs(page, MEDIA_DATA)
  await openForBoard(page, board, '/cms/media')
  const rows = page
    .getByRole('list', { name: 'Media caricati' })
    .getByRole('button')
  await rows.first().waitFor()
  if (state !== -1) {
    await rows.nth(state === 0 ? 0 : 2).click()
    await page.getByRole('button', { name: 'Descrivi l’immagine' }).waitFor()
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

      const prepare = async (mockup: Page) => {
        if (!board.startsWith('TMediaD')) {
          await writeRows(mockup)
        }
        if (state !== -1) {
          await writePanel(mockup, state)
          // Wanted difference: an alt field is 20px taller than the board's,
          // with a strip under the text where the editor's counter covers
          // none of it. The border goes round text and strip.
          await mockup.evaluate(() => {
            for (const text of document.querySelectorAll<HTMLElement>(
              '.dr textarea',
            )) {
              const field = document.createElement('div')
              const { border, borderRadius, background } =
                getComputedStyle(text)
              Object.assign(field.style, {
                border,
                borderRadius,
                background,
                paddingBottom: '20px',
              })
              text.style.cssText +=
                ';border:0;border-radius:0;background:none;display:block;width:100%'
              text.replaceWith(field)
              field.append(text)
            }
          })
        }
        // The second panel's board forgets to mark its row.
        if (board === 'Media' && state === 1) {
          await mockup.evaluate(() => {
            document
              .querySelectorAll('.list > .row, .list > button')[2]
              ?.classList.add('on')
          })
        }
      }
      const height = await toBoardWindow(ownerPage, {
        browser,
        board,
        state,
        prepare,
      })

      if (state !== -1) {
        await expectCountersInsideTheirFields(ownerPage)
        await ownerPage.addStyleTag({
          content: '.astryx-text-area-counter { visibility: hidden }',
        })
      }

      await expectToOverlayCmsBoard({
        page: ownerPage,
        browser,
        board,
        label: `${board}-${String(state)}`,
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

test('the count of a full alt text stays in the corner of its field', async ({
  ownerPage,
}) => {
  await openState(ownerPage, 'Media', 0)
  const field = ownerPage.getByRole('textbox', { name: 'Alt · Italiano' })

  // The longest text the field takes, then one that just fills a line.
  for (const text of ['parola '.repeat(43).slice(0, 300), 'a '.repeat(30)]) {
    await field.fill(text)
    await expectCountersInsideTheirFields(ownerPage)
    await field.locator('..').screenshot({
      path: test.info().outputPath(`counter-${String(text.length)}.png`),
    })
  }
})
