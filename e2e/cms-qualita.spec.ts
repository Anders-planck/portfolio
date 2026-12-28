import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import {
  DOCUMENT,
  GLOSSARY,
  openScreen,
  OVERVIEW,
  RULES,
  SOURCES,
} from './cms-qualita-data'
import { test } from './cms-test'
import { waitForStillness } from './stillness.fixture'

/**
 * Fonti, Regole and Traduzioni at every width, with their panels open: nothing
 * scrolls sideways, nothing is cut at 1024, what is touched is 44px and axe
 * finds nothing. The data is the boards', so nothing is written.
 */

const QUERIES = {
  'metrics:getSourcesOverview': SOURCES,
  'rules:getRulesOverview': RULES,
  'translations:getOverview': OVERVIEW,
  'translations:listGlossaryTerms': GLOSSARY,
  'translations:getDocument': DOCUMENT,
}

/** Each screen, and what opens each of its panels. */
const SCREENS = [
  { path: '/cms/fonti', opens: [null, /ereceipts-js-sdk/, /LECO.*Conteggio/] },
  { path: '/cms/fonti', opens: ['Nuova fonte'] },
  { path: '/cms/regole', opens: [null] },
  {
    path: '/cms/traduzioni',
    opens: [null, /Review agenti in EN/, /Glossario del sito/],
  },
] as const

const WIDTHS = [320, 390, 768, 1024] as const

async function open(page: Page, path: string, name: string | RegExp | null) {
  // A computer board: a phone one adds its own touch emulation, and the
  // resizes below then lose the finger. These contexts have their own.
  await openScreen(page, 'Fonti', path, QUERIES)
  await page.setViewportSize({ width: 390, height: 844 })
  // The phone's shape comes a render after the resize; the menu button comes
  // in the same one, from the same media query.
  await page.getByRole('button', { name: 'Apri il menu' }).waitFor()
  if (name !== null) {
    await page.getByRole('button', { name }).first().click()
    await page.getByRole('heading', { level: 2 }).first().waitFor()
  }
}

/** Scrolled sideways: the page, its column or a sheet; and cut texts. */
const findSideways = (page: Page) =>
  page.evaluate(() =>
    [
      document.documentElement,
      ...document.querySelectorAll<HTMLElement>('main, dialog, aside'),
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

/** Controls a finger misses: less than 44px of them answer up and down. */
const findSmallTargets = (page: Page) =>
  page.evaluate(() => {
    const scope = document.querySelector('dialog[open]') ?? document.body
    const controls = scope.querySelectorAll<HTMLElement>(
      'main button, main select, main input, main textarea, dialog button, dialog select, dialog input, dialog textarea',
    )
    return [...controls]
      .filter((control) => {
        // The whole row or field answers for what is drawn smaller inside it.
        // A Selector's box and a row open from edge to edge (the next test
        // taps both); a row's other buttons answer for themselves.
        const target =
          control.closest<HTMLElement>('label, .astryx-selector') ??
          (control instanceof HTMLInputElement ||
          control.matches('li > [data-astryx-focus-owner]')
            ? (control.parentElement ?? control)
            : control)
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
        return [-21, 21].some((offset) => {
          const hit = document.elementFromPoint(across, middle + offset)
          return !target.contains(hit)
        })
      })
      .map(
        (control) =>
          `${control.tagName} ${control.getAttribute('aria-label') ?? control.textContent} ${String(control.getBoundingClientRect().height)}`,
      )
  })

test.describe('by touch', () => {
  test.use({ hasTouch: true, isMobile: true })

  for (const { path, opens } of SCREENS) {
    for (const name of opens) {
      test(`${path} ${String(name)}: fits and is touchable`, async ({
        ownerPage,
      }) => {
        await open(ownerPage, path, name)

        for (const width of WIDTHS) {
          await ownerPage.setViewportSize({ width, height: 844 })
          // The rows take the phone's shape a moment after the resize.
          await expect
            .poll(() => findSideways(ownerPage), String(width))
            .toEqual([])
        }
        expect(await findCutTexts(ownerPage), 'cut at 1024').toEqual([])
        // Opened again: a resized panel is not the phone's sheet at once.
        await open(ownerPage, path, name)
        expect(await findSmallTargets(ownerPage)).toEqual([])
      })
    }
  }
})

test.describe('a tap at the edge of a box', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('opens a selector', async ({ ownerPage }) => {
    await open(ownerPage, '/cms/regole', null)
    // The rows are redrawn when the rules arrive.
    await expect(ownerPage.getByText('8 salvati')).toBeVisible()
    const selector = ownerPage.locator('.astryx-selector').first()
    await selector.scrollIntoViewIfNeeded()
    const box = await selector.boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(44)

    await ownerPage.touchscreen.tap(
      (box?.x ?? 0) + (box?.width ?? 0) / 2,
      (box?.y ?? 0) + 2,
    )
    await expect(ownerPage.getByRole('option')).toHaveCount(2)
  })

  test('opens a row', async ({ ownerPage }) => {
    await open(ownerPage, '/cms/fonti', null)
    const row = ownerPage
      .getByRole('listitem')
      .filter({ hasText: 'example/expo-mtls' })
    await row.scrollIntoViewIfNeeded()
    const box = await row.boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(44)

    await ownerPage.touchscreen.tap((box?.x ?? 0) + 140, (box?.y ?? 0) + 3)
    await expect(ownerPage.getByRole('dialog')).toBeVisible()
  })
})

for (const { path, opens } of SCREENS) {
  for (const name of opens) {
    test(`${path} ${String(name)}: no accessibility violations`, async ({
      ownerPage,
    }) => {
      await open(ownerPage, path, name)

      const { violations } = await new AxeBuilder({ page: ownerPage }).analyze()

      expect(
        violations.map(
          ({ id, nodes }) =>
            `${id}: ${nodes.map((node) => node.target).join(' ')}`,
        ),
      ).toEqual([])
    })
  }
}

test.describe('the count day by touch', () => {
  test.use({ hasTouch: true, isMobile: true })

  // A touch screen's date field draws its value in a span of its own, which
  // the theme must not take for the placeholder.
  test('a chosen day reads in the ink of the other fields', async ({
    ownerPage,
  }) => {
    await open(ownerPage, '/cms/fonti', /LECO.*Conteggio/)
    const sheet = ownerPage.getByRole('dialog')
    const day = sheet.getByLabel(/Giorno del conteggio/)
    await day.fill('2026-01-15')
    // While it has the focus the input draws the date itself.
    await day.blur()

    const ink = await sheet
      .getByRole('spinbutton')
      .evaluate((input) => getComputedStyle(input).color)
    const shown = sheet.locator('input[type="date"] + span[aria-hidden]')
    await expect(shown).toContainText('2026')
    await expect(shown).toHaveCSS('color', ink)
  })
})

// Long words on both sides: the state wraps, the name keeps a column.
test('a failing source with a long name is not squeezed on a phone', async ({
  ownerPage,
}) => {
  const label = 'Download nell’ultimo anno di un pacchetto dal nome lungo'
  const [first, ...rest] = SOURCES.metrics
  await openScreen(ownerPage, 'TFonti', '/cms/fonti', {
    ...QUERIES,
    'metrics:getSourcesOverview': {
      ...SOURCES,
      metrics: [
        {
          ...first,
          label,
          display: null,
          status: {
            kind: 'failing',
            failedAt: Date.parse('2026-12-23T08:00:00Z'),
            reason: { kind: 'http', status: 404 },
          },
        },
        ...rest,
      ],
    },
  })

  const name = await ownerPage.getByText(label).boundingBox()
  expect(name?.width).toBeGreaterThanOrEqual(100)
})

// The sheet scrolls; a message in it must not shrink under its own words.
test.describe('the phone sheet with a refusal', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('a refused new source shows each reason whole on a phone', async ({
    ownerPage,
  }) => {
    await open(ownerPage, '/cms/fonti', 'Nuova fonte')
    await ownerPage.getByRole('combobox', { name: 'Tipo' }).click()
    await ownerPage
      .getByRole('option', { name: 'GitHub: commit miei nei repo' })
      .click()
    await ownerPage.getByRole('button', { name: 'Crea fonte' }).click()
    await expect(ownerPage.getByRole('alert').first()).toContainText('Chiave')

    expect(
      await ownerPage.getByRole('alert').evaluateAll((alerts) =>
        alerts
          // Shorter than its words and padding: it was squeezed.
          .filter((alert) => {
            const words = alert.querySelector('span')
            const { paddingTop, paddingBottom } = getComputedStyle(alert)
            const needed =
              (words?.getBoundingClientRect().height ?? 0) +
              parseFloat(paddingTop) +
              parseFloat(paddingBottom)
            return alert.clientHeight < Math.floor(needed)
          })
          .map((alert) => alert.textContent),
      ),
    ).toEqual([])
  })
})

// A field in error must not save the last value it accepted.
test.describe('a manual count with a field in error', () => {
  const WRONG_FIELDS = [
    {
      field: /Giorno del conteggio/,
      typed: '31/12/2099',
      message: 'Correggi il giorno del conteggio.',
      reason: /Inserisci una data non oltre il/,
    },
    {
      field: /Valore contato/,
      typed: '41x',
      message: 'Correggi il valore.',
      reason: /Numero non valido/,
    },
  ]

  for (const { field, typed, message, reason } of WRONG_FIELDS) {
    test(`does not save: ${typed}`, async ({ ownerPage }) => {
      await openScreen(ownerPage, 'Fonti', '/cms/fonti', QUERIES)
      await ownerPage.getByRole('button', { name: /LECO.*Conteggio/ }).click()
      const panel = ownerPage.getByRole('complementary')
      await panel.getByRole('textbox', { name: /Prova/ }).fill('A mano')
      await panel.getByRole('spinbutton', { name: /Valore/ }).fill('40')

      const input = panel.getByLabel(field).first()
      await input.click()
      await input.press('ControlOrMeta+a')
      await input.pressSequentially(typed)
      await panel.getByRole('button', { name: 'Registra conteggio' }).click()

      await expect(panel.getByText(message)).toBeVisible()
      await expect(input).toHaveValue(typed)
      // The field's own words, and its calendar's, in Italian.
      await expect(panel.getByText(reason).first()).toBeVisible()
      await expect(
        panel.getByRole('button', { name: 'Apri il calendario' }),
      ).toBeVisible()
    })
  }
})

/** Words of the lists drawn over two lines; a path may break anywhere. */
const findBrokenWords = (page: Page) =>
  page.evaluate(() => {
    const broken: string[] = []
    const walker = document.createTreeWalker(
      document.querySelector('main') ?? document.body,
      NodeFilter.SHOW_TEXT,
    )
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest('li, [role="table"]') === null) {
        continue
      }
      for (const match of (node.textContent ?? '').matchAll(/\p{L}{2,}/gu)) {
        const word = document.createRange()
        word.setStart(node, match.index)
        word.setEnd(node, match.index + match[0].length)
        const lines = new Set(
          [...word.getClientRects()].map((box) => Math.round(box.top)),
        )
        // A path has a slash and no space; a name with a slash has both.
        if (
          lines.size > 1 &&
          !/^[^ ]*\/[^ ]*$/.test(node.parentElement?.textContent ?? '')
        ) {
          broken.push(match[0])
        }
      }
    }
    return broken
  })

// Beside the open panel the list is narrow: the names still have to read.
test('Fonti keeps its names beside a panel', async ({ ownerPage }) => {
  await openScreen(ownerPage, 'Fonti', '/cms/fonti', QUERIES)
  await ownerPage.getByRole('button', { name: /LECO.*Conteggio/ }).click()
  for (const width of [1100, 1180, 1280, 1366]) {
    await ownerPage.setViewportSize({ width, height: 900 })
    // The rows redraw when the window passes a breakpoint.
    await waitForStillness(ownerPage)
    await expect
      .poll(
        () =>
          ownerPage.locator('main li *').evaluateAll((elements) =>
            elements
              // Cut short of the width a name can be read in.
              .filter(
                (element) =>
                  getComputedStyle(element).textOverflow === 'ellipsis' &&
                  element.scrollWidth > element.clientWidth &&
                  element.clientWidth < 120,
              )
              .map((element) => element.textContent),
          ),
        { message: `at ${String(width)}` },
      )
      .toEqual([])
  }
})

/** Names of rows drawn with an end or a line missing. */
const findCutNames = (page: Page) =>
  page
    .locator('main li > button [data-type="body"]')
    .evaluateAll((names) =>
      names
        .filter(
          (name) =>
            name.scrollWidth > name.clientWidth ||
            name.scrollHeight > name.clientHeight + 1,
        )
        .map((name) => name.textContent),
    )

/** The longest names the seeded sources have; several share their start. */
const LONG_NAMES = [
  'commit con un agente in expo-mutual-tls',
  'commit con un agente nella pizzeria',
  'commit con un agente nell’SDK',
  'commit con un agente in Parseur',
  'download/anno expo-mutual-tls',
  'download/anno SDK e-receipts',
]

// The seeded names have a slash among ordinary words: none may break in half.
for (const [screen, path] of [
  ['Fonti', '/cms/fonti'],
  ['Traduzioni', '/cms/traduzioni'],
] as const) {
  for (const width of [320, 360, 390]) {
    test(`${path} breaks no word at ${String(width)}`, async ({
      ownerPage,
    }) => {
      await openScreen(ownerPage, screen, path, {
        ...QUERIES,
        'metrics:getSourcesOverview': {
          ...SOURCES,
          metrics: SOURCES.metrics.map((metric, index) => ({
            ...metric,
            label: LONG_NAMES[index] ?? metric.label,
          })),
        },
      })
      await ownerPage.setViewportSize({ width, height: 800 })

      await expect.poll(() => findBrokenWords(ownerPage)).toEqual([])
      if (screen === 'Fonti') {
        // Where the row may break, a screen reader still reads one word.
        await expect(
          ownerPage.getByRole('button', {
            name: /download\/anno SDK e-receipts/,
          }),
        ).toBeVisible()
      }
    })
  }
}

const FAILING = {
  kind: 'failing',
  failedAt: Date.UTC(2026, 11, 23, 8),
  reason: { kind: 'http', status: 503 },
}
const NEVER_VALUED = { display: null, verifiedAt: null }

/** Sources as they are, then with the long states on the longest names. */
const STATES = {
  answering: [],
  silent: [
    { status: FAILING },
    { status: FAILING, ...NEVER_VALUED },
    { status: { kind: 'awaiting-reading' }, ...NEVER_VALUED },
  ],
}

// One load for each width: the rows are read as that window draws them.
// The window is sized after `openScreen`, which sets its own.
for (const width of [1100, 1180, 1300]) {
  for (const [state, patches] of Object.entries(STATES)) {
    test(`Fonti writes ${state} names whole beside a panel at ${String(width)}`, async ({
      ownerPage,
    }) => {
      await openScreen(ownerPage, 'Fonti', '/cms/fonti', {
        ...QUERIES,
        'metrics:getSourcesOverview': {
          ...SOURCES,
          metrics: SOURCES.metrics.map((metric, index) => ({
            ...metric,
            ...patches[index],
            label: LONG_NAMES[index] ?? metric.label,
          })),
        },
      })
      await ownerPage.setViewportSize({ width, height: 900 })
      await waitForStillness(ownerPage)
      await ownerPage.getByRole('button', { name: /LECO.*Conteggio/ }).click()
      await waitForStillness(ownerPage)

      await expect.poll(() => findCutNames(ownerPage)).toEqual([])
      expect(await findBrokenWords(ownerPage)).toEqual([])
    })
  }
}
