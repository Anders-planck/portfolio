import { expect, type Locator, type Page } from '@playwright/test'

import { test } from './cms-test'
import {
  expectPartToOverlay,
  expectSheetTopToOverlay,
  openForBoard,
} from './visual/cms-board'
import { stubConvexQueries } from './visual/convex-stub'

/**
 * The shared parts whose screens the next tickets build, against the boards of
 * those screens: the section rows (open, hovered), the panel's head, fields
 * and foot (Progetto) and the confirmation (ProgettiElimina), on the reference
 * page /cms/parti, which says the boards' words.
 */

const SHELL_DATA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
}

const blank = (all: string, kept: string) =>
  `${all} { visibility: hidden } ${kept}, ${kept} * { visibility: visible }`

/** The boards name their open section `i`. */
// eslint-disable-next-line id-length
const toBoardState = (section: number) => ({ i: section })

async function openParts(page: Page, board: string) {
  await stubConvexQueries(page, SHELL_DATA)
  await openForBoard(page, board, '/cms/parti')
  await page.getByRole('heading', { level: 1, name: 'Parti comuni' }).waitFor()
}

const list = (page: Page) =>
  page.getByRole('list', { name: 'Sezioni del progetto' })

const openScheda = (page: Page) =>
  list(page)
    .getByRole('button', { name: /^Scheda/ })
    .click()

test('the rows with one open and one hovered match Progetto', async ({
  ownerPage,
  browser,
}) => {
  await openParts(ownerPage, 'Progetto')
  await openScheda(ownerPage)
  await expectPartToOverlay({
    page: ownerPage,
    browser,
    board: 'Progetto',
    label: 'Progetto-rows',
    state: toBoardState(0),
    live: list(ownerPage),
    hovered: list(ownerPage).getByRole('button', { name: /^Numeri/ }),
    drawn: (mockup) => mockup.locator('.list').first(),
    // Hovering the board's second row, as here.
    style: {
      live: '',
      drawn: '.lr .list > :nth-child(2) { background: #fafafa }',
    },
  })
})

test('the rows on a phone match TProgetto', async ({ ownerPage, browser }) => {
  await openParts(ownerPage, 'TProgetto')

  await expectPartToOverlay({
    page: ownerPage,
    browser,
    board: 'TProgetto',
    label: 'TProgetto-rows',
    state: toBoardState(-1),
    live: list(ownerPage),
    drawn: (mockup) => mockup.locator('.list').first(),
  })
})

for (const board of ['Progetto', 'TProgettoD']) {
  test(`the panel matches ${board}`, async ({ ownerPage, browser }) => {
    await openParts(ownerPage, board)
    await openScheda(ownerPage)
    // Phone: the sheet; computer: the column.
    const panel = ownerPage.getByRole(
      board === 'Progetto' ? 'complementary' : 'dialog',
      {
        name: 'Scheda',
      },
    )
    const head = panel
      .getByRole('heading', { name: 'Scheda' })
      .locator('xpath=../..')
    const foot = panel
      .getByRole('button', { name: 'Numeri' })
      .locator('xpath=..')
    // The pointer and the focus ring would light the close button.
    await ownerPage.mouse.move(0, 0)
    await ownerPage.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    })

    const pieces = [
      ['head', head, '.dh'],
      ['title', panel.locator('.astryx-field').nth(0), '.db > label >> nth=0'],
      [
        'summary',
        panel.locator('.astryx-field').nth(1),
        '.db > label >> nth=1',
      ],
      ['foot', foot, '.df'],
    ] as const
    for (const [name, live, drawn] of pieces) {
      await expectPartToOverlay({
        page: ownerPage,
        browser,
        board,
        label: `${board}-${name}`,
        state: toBoardState(0),
        live,
        drawn: (mockup) => mockup.locator(drawn),
        // Phone fields are 44px to the touch here, 40 on the board.
        ...(board === 'TProgettoD' && {
          style: { live: '', drawn: 'input.in { min-height: 44px }' },
        }),
      })
    }
  })
}

/** Each control against the first board that draws it, at 1440 and 390. */
const CONTROLS = [
  { name: 'switch-on', board: 'Pagine', drawn: '.sw[aria-checked="true"]' },
  { name: 'switch-off', board: 'Progetto', drawn: '.sw[aria-checked="false"]' },
  { name: 'locale', board: 'Pagine', drawn: '.hd .seg' },
  { name: 'switch-on', board: 'TPagineD', drawn: '.sw[aria-checked="true"]' },
  {
    name: 'switch-off',
    board: 'TProgettoD',
    drawn: '.sw[aria-checked="false"]',
  },
  { name: 'locale', board: 'TPagine', drawn: '.hd .seg' },
] as const

for (const { name, board, drawn } of CONTROLS) {
  test(`the ${name} control matches ${board}`, async ({
    ownerPage,
    browser,
  }) => {
    await openParts(ownerPage, board)
    const live = {
      'switch-on': ownerPage.locator('.astryx-switch[data-checked]').first(),
      'switch-off': ownerPage
        .locator('.astryx-switch:not([data-checked])')
        .first(),
      locale: ownerPage.getByRole('radiogroup', { name: 'Lingua' }),
    }[name]

    await expectPartToOverlay({
      page: ownerPage,
      browser,
      board,
      label: `${board}-${name}`,
      // Progetto draws its switches in its first panel.
      ...(name === 'switch-off' && { state: toBoardState(0) }),
      live,
      drawn: (mockup) => mockup.locator(drawn).first(),
    })
  })
}

test('the top of a phone sheet matches TProgettoD', async ({
  ownerPage,
  browser,
}) => {
  await openParts(ownerPage, 'TProgettoD')
  await openScheda(ownerPage)
  await ownerPage.getByRole('dialog').waitFor()

  await expectSheetTopToOverlay({
    page: ownerPage,
    browser,
    board: 'TProgettoD',
    label: 'TProgettoD-sheet',
    state: toBoardState(0),
  })
})

test('a list in a sheet keeps its height while the body scrolls', async ({
  ownerPage,
}) => {
  await openParts(ownerPage, 'TProgetto')
  await openScheda(ownerPage)
  const body = ownerPage
    .getByRole('dialog')
    .getByRole('textbox', { name: 'Titolo' })
    .first()
  await body.waitFor()

  // The page's own list, put in the scrolling body over content taller than it.
  const [before, after] = await list(ownerPage).evaluate((element) => {
    const scroller = [...document.querySelectorAll('dialog[open] *')].find(
      (node) => getComputedStyle(node).overflowY === 'auto',
    )
    if (!scroller) throw new Error('no scrolling body')
    const height = element.getBoundingClientRect().height
    const copy = element.cloneNode(true) as HTMLElement
    const tall = document.createElement('div')
    tall.style.cssText = 'flex: none; height: 2000px'
    scroller.append(copy, tall)
    return [height, copy.getBoundingClientRect().height]
  })

  expect(after).toBe(before)
})

// The boards draw the browser's own box, whose greys differ between macOS and
// Linux: the theme's is checked by its measures, not against a picture.
test('the checkbox is the boards’ native box', async ({ ownerPage }) => {
  await openParts(ownerPage, 'Progetto')
  const box = ownerPage.locator('.astryx-checkbox-indicator').first()

  await expect(box).toHaveCSS('width', '18px')
  await expect(box).toHaveCSS('height', '18px')
  await expect(box).toHaveCSS('border-radius', '2.5px')
  await expect(box).toHaveCSS('border-color', 'rgb(118, 118, 118)')
})

// The track stays 40 by 24, as the comparisons above see it.
test('a switch is 44px to the touch on a phone', async ({ ownerPage }) => {
  await openParts(ownerPage, 'TProgetto')
  const input = ownerPage.getByRole('switch', { name: 'Visibile' })

  await expect(input).toHaveCSS('width', '44px')
  await expect(input).toHaveCSS('height', '44px')
})

for (const board of ['ProgettiElimina', 'TProgettiElimina']) {
  test(`the confirmation matches ${board}`, async ({ ownerPage, browser }) => {
    await openParts(ownerPage, board)
    await ownerPage
      .getByRole('button', { name: 'Elimina il progetto senza titolo' })
      .click()
    const dialog = ownerPage.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Elimina il progetto' }).waitFor()
    await ownerPage.mouse.move(0, 0)
    await ownerPage.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    })

    await expectPartToOverlay({
      page: ownerPage,
      browser,
      board,
      label: board,
      live: dialog,
      isPinned: false,
      drawn: (mockup) => mockup.locator('.dlg > div'),
      // Only the dialog is compared: what its corners show is blanked. The
      // page behind it is compared whole in cms-projects-fidelity, «Progetti
      // matches ProgettiElimina / TProgettiElimina, state 10».
      style: {
        live: `${blank('body *', 'dialog[open]')} body, dialog::backdrop { background: #fff }`,
        drawn: `${blank('body *', '.dlg')} body, .dlg { background: #fff }`,
      },
    })
  })
}

// What Astryx's own styles decide, so that an upgrade cannot undo the theme.

const openFields = async (page: Page, board: string) => {
  await openParts(page, board)
  await page.getByRole('button', { name: /^Numeri/ }).click()
  await page.getByRole('radiogroup', { name: 'Fonte principale' }).waitFor()
}

const blue = 'rgb(1, 113, 227)'
const placeholderGrey = 'rgb(117, 117, 117)'

test('every control has the boards’ focus ring', async ({
  ownerPage: page,
}) => {
  // The control that takes focus, and the element that draws its ring.
  const expectRing = async (control: Locator, ring = control) => {
    // After a key, focus moved by script counts as keyboard focus.
    await page.keyboard.press('Shift')
    await control.focus()
    await expect(ring).toHaveCSS('outline', `2px solid ${blue}`)
    await expect(ring).toHaveCSS('outline-offset', '2px')
  }
  const part = (name: string) => page.locator(`.astryx-${name}`).first()

  await openParts(page, 'Progetto')
  await expectRing(
    page.getByRole('checkbox').first(),
    part('checkbox-indicator'),
  )
  await expectRing(
    page.getByRole('switch', { name: 'Visibile' }),
    part('switch'),
  )
  await expectRing(page.getByRole('radio', { name: 'IT' }))

  await openFields(page, 'Progetto')
  await expectRing(
    page.getByRole('combobox', { name: 'Letto il' }),
    part('date-input'),
  )
  await expectRing(
    page.getByRole('button', { name: 'Apri il calendario' }).first(),
  )
  await expectRing(
    page.getByRole('spinbutton', { name: 'Quante volte' }),
    part('number-input'),
  )
  await expectRing(
    page.getByRole('textbox', { name: 'Indirizzo' }),
    page.locator('.astryx-text-input', {
      has: page.getByRole('textbox', { name: 'Indirizzo' }),
    }),
  )
  await expectRing(
    page.getByRole('combobox', { name: 'Fonte', exact: true }),
    part('selector'),
  )
  await expectRing(
    page.getByRole('combobox', { name: 'Altre fonti' }),
    part('multi-selector'),
  )
  await expectRing(page.getByRole('button', { name: /Allegato/ }))
  await expectRing(
    page.getByRole('radio', { name: 'npm' }),
    page
      .getByRole('radiogroup', { name: 'Fonte principale' })
      .locator('.astryx-radio-indicator')
      .first(),
  )
})

test('a field’s help sits under it, 6px away', async ({ ownerPage: page }) => {
  await openFields(page, 'Progetto')
  const field = await page
    .locator('.astryx-text-input', {
      has: page.getByRole('textbox', { name: 'Indirizzo' }),
    })
    .boundingBox()
  const help = await page.getByText('Inizia con una barra.').boundingBox()

  expect(help?.y).toBe((field?.y ?? 0) + (field?.height ?? 0) + 6)
})

test('a selector’s error icon is 12px from the edge', async ({
  ownerPage: page,
}) => {
  await openFields(page, 'Progetto')
  const selector = page.locator('.astryx-selector', {
    has: page.getByRole('combobox', { name: 'Fonte di riserva' }),
  })
  const field = await selector.boundingBox()
  const icon = await selector.locator('svg').last().boundingBox()

  expect(
    (field?.x ?? 0) + (field?.width ?? 0) - (icon?.x ?? 0) - (icon?.width ?? 0),
  ).toBe(13)
})

test('ticks and placeholders are the boards’', async ({ ownerPage: page }) => {
  await openFields(page, 'Progetto')
  const box = (name: string) =>
    page
      .locator('.astryx-checkbox-input', {
        has: page.getByRole('checkbox', { name }),
      })
      .locator('.astryx-checkbox-indicator')
  // One tick: the theme's, with Astryx's own hidden.
  await expect(box('Bussola')).toHaveCSS('background-color', 'rgb(27, 27, 27)')
  await expect(box('Bussola')).not.toHaveCSS('background-image', 'none')
  await expect(
    box('Bussola').locator('.astryx-checkbox-indicator-check'),
  ).toBeHidden()
  // One dash, and no tick under it.
  await expect(box('Tutti')).toHaveCSS('background-color', 'rgb(27, 27, 27)')
  await expect(box('Tutti')).toHaveCSS('background-image', 'none')
  await expect(
    box('Tutti').locator('.astryx-checkbox-indicator-dash'),
  ).toBeVisible()
  const radios = page.getByRole('radiogroup', { name: 'Fonte principale' })
  await expect(radios.locator('.astryx-radio-indicator').first()).toHaveCSS(
    'border-color',
    'rgb(27, 27, 27)',
  )
  await expect(radios.locator('.astryx-radio-indicator-dot')).toHaveCount(1)

  const date = page.getByRole('combobox', { name: 'Letto il' })
  expect(
    await date.evaluate(
      (input) => getComputedStyle(input, '::placeholder').color,
    ),
  ).toBe(placeholderGrey)
})

test('a mouse on a narrow window leaves the calendar as it is', async ({
  ownerPage: page,
}) => {
  await openFields(page, 'Progetto')
  await page.setViewportSize({ width: 800, height: 900 })
  await page.getByRole('button', { name: 'Apri il calendario' }).first().click()
  // The month arrows keep their place: the field's own 44px rules and its
  // negative margins stop at the field.
  for (const name of ['Mese precedente', 'Mese successivo']) {
    await expect(page.getByRole('button', { name })).toHaveCSS('margin', '0px')
  }
})

test('both calendars start the week on Monday', async ({ ownerPage: page }) => {
  await openFields(page, 'Progetto')
  const open = page.getByRole('button', { name: 'Apri il calendario' })
  await expect(open).toHaveCount(2)
  for (const calendar of [open.first(), open.last()]) {
    await calendar.click()
    const weekdays = page.getByRole('columnheader').filter({ visible: true })
    await expect(weekdays.first()).toHaveText(/^lu/i)
    await page.keyboard.press('Escape')
    await expect(weekdays).toHaveCount(0)
  }
})

test('on a phone the fields are 44px to the touch and keep the boards’ type', async ({
  ownerPage: page,
}) => {
  await openFields(page, 'TProgetto')
  const input = page.locator('.astryx-date-input input').first()
  const calendar = page
    .getByRole('button', { name: 'Apri il calendario', includeHidden: true })
    .first()

  for (const target of [
    input,
    calendar,
    page.locator('.astryx-date-time-input input[type=date]'),
    page.locator('.astryx-date-time-input input[type=time]'),
  ]) {
    expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  }
  // Its icon is where the other fields' text starts: 12px inside the border.
  const icons = await page
    .getByRole('button', { name: 'Apri il calendario', includeHidden: true })
    .evaluateAll((buttons) =>
      buttons.flatMap((button) => {
        const field = button.closest(
          '.astryx-date-input, [class*="astryx-date-time-input-"]',
        )
        const icon = button.querySelector('svg')
        return field && icon
          ? [
              icon.getBoundingClientRect().x -
                field.getBoundingClientRect().x -
                field.clientLeft,
            ]
          : []
      }),
    )
  expect(icons.length).toBeGreaterThan(0)
  expect(icons).toEqual(icons.map(() => 12))
  expect((await calendar.boundingBox())?.width).toBeGreaterThanOrEqual(44)
  // The calendar button stops where the text starts.
  const button = await calendar.boundingBox()
  expect((button?.x ?? 0) + (button?.width ?? 0)).toBeLessThanOrEqual(
    (await input.boundingBox())?.x ?? 0,
  )
  await expect(page.getByText('Seleziona una data').first()).toHaveCSS(
    'color',
    placeholderGrey,
  )
  for (const row of [
    '.astryx-checkbox-input:has(input):visible',
    '.astryx-radio-list-item',
  ]) {
    expect(
      (await page.locator(row).last().boundingBox())?.height,
    ).toBeGreaterThanOrEqual(44)
  }
  expect(
    await page.evaluate(() => {
      const code = document.createElement('code')
      document.querySelector('[data-astryx-theme="cms"]')?.append(code)
      return getComputedStyle(code).getPropertyValue('--font-family-code')
    }),
  ).toBe('ui-monospace, "SF Mono", Menlo, monospace')
})

test('a tap just above or below a switch changes it once', async ({
  ownerPage: page,
}) => {
  await openParts(page, 'TProgetto')
  const toggle = page.getByRole('switch', { name: 'In corso' })
  // The input is 44px and the track 24: 1px inside the input's edges is 9px
  // above and 9px below the track. A click there fails if it lands elsewhere.
  for (const [offset, isOn] of [
    [1, true],
    [43, false],
  ] as const) {
    await toggle.click({
      position: Object.fromEntries([
        ['x', 22],
        ['y', offset],
      ]) as Record<'x' | 'y', number>,
    })
    await expect(toggle).toBeChecked({ checked: isOn })
  }
})
