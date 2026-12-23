import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { stubConvexQueries } from './visual/convex-stub'

/**
 * How the shared parts behave in a browser, on the reference page /cms/parti:
 * keyboard, focus, motion, accessibility and widths.
 */

const SHELL_DATA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
}

async function openParts(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height })
  await stubConvexQueries(page, SHELL_DATA)
  await page.goto('/cms/parti')
  await page.getByRole('heading', { level: 1, name: 'Parti comuni' }).waitFor()
}

const row = (page: Page, name: string) =>
  page
    .getByRole('list', { name: 'Sezioni del progetto' })
    .getByRole('button', { name: new RegExp(`^${name}`) })

const findViolations = async (page: Page) => {
  // A panel still fading in reads as low contrast.
  await page.evaluate(() =>
    Promise.all(
      document.getAnimations().map((animation) => animation.finished),
    ),
  )
  return (await new AxeBuilder({ page }).analyze()).violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(' ')}`,
  )
}

/** Scrolled or cut sideways: the page, or the screen's own area. */
const findSidewaysScroll = (page: Page) =>
  page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('main, dialog')]
      .filter((element) => element.scrollWidth > element.clientWidth + 1)
      .map((element) => element.tagName),
  )

test('"Vai al contenuto" moves the focus into the content', async ({
  ownerPage,
}) => {
  await openParts(ownerPage, 1440)

  await ownerPage.getByRole('link', { name: 'Vai al contenuto' }).focus()
  await ownerPage.keyboard.press('Enter')
  await expect(ownerPage.getByRole('main')).toBeFocused()
  await ownerPage.keyboard.press('Tab')

  expect(
    await ownerPage.evaluate(
      () => !!document.activeElement?.closest('main:not(:focus)'),
    ),
  ).toBe(true)
})

test('the computer panel is not modal: another row opens and is announced', async ({
  ownerPage,
}) => {
  await openParts(ownerPage, 1440)
  await row(ownerPage, 'Scheda').click()
  await expect(
    ownerPage.getByRole('complementary', { name: 'Scheda' }),
  ).toBeVisible()

  await row(ownerPage, 'Numeri').click()
  await expect(ownerPage.getByRole('heading', { name: 'Numeri' })).toBeFocused()
  expect(await findViolations(ownerPage)).toEqual([])

  await ownerPage.keyboard.press('Escape')
  await expect(ownerPage.getByRole('complementary')).toHaveCount(0)
  await expect(row(ownerPage, 'Numeri')).toBeFocused()
})

for (const [layer, control, shown] of [
  ['a calendar', /Letto il/, 'dialog'],
  ['a tooltip', 'Rileggi', 'tooltip'],
] as const) {
  test(`Escape with ${layer} open over the panel closes only that`, async ({
    ownerPage,
  }) => {
    await openParts(ownerPage, 1440)
    await row(ownerPage, 'Numeri').click()
    const panel = ownerPage.getByRole('complementary', { name: 'Numeri' })
    const trigger = panel.getByRole(
      layer === 'a tooltip' ? 'button' : 'combobox',
      {
        name: control,
      },
    )
    await trigger.focus()
    if (layer === 'a calendar') {
      await ownerPage.keyboard.press('Alt+ArrowDown')
    } else {
      await trigger.hover()
    }
    await expect(ownerPage.getByRole(shown)).toBeVisible()

    await ownerPage.keyboard.press('Escape')

    await expect(ownerPage.getByRole(shown)).toBeHidden()
    await expect(panel).toBeVisible()
    await ownerPage.keyboard.press('Escape')
    await expect(panel).toBeHidden()
  })
}

test('the phone sheet keeps the focus and gives it back', async ({
  ownerPage,
}) => {
  await openParts(ownerPage, 390, 844)
  await row(ownerPage, 'Scheda').focus()
  await ownerPage.keyboard.press('Enter')
  const sheet = ownerPage.getByRole('dialog', { name: 'Scheda' })
  await expect(sheet).toBeVisible()
  expect(await findViolations(ownerPage)).toEqual([])

  for (let press = 0; press < 12; press += 1) {
    await ownerPage.keyboard.press('Tab')
    expect(
      await sheet.evaluate((node) => node.contains(document.activeElement)),
    ).toBe(true)
  }
  await ownerPage.keyboard.press('Escape')
  await expect(ownerPage.getByRole('dialog')).toHaveCount(0)
  await expect(row(ownerPage, 'Scheda')).toBeFocused()
})

for (const [width, panel] of [
  [1440, 'complementary'],
  [390, 'dialog'],
] as const) {
  test(`the panel comes in over 280ms, and at once with reduced motion (${panel})`, async ({
    ownerPage,
  }) => {
    await openParts(ownerPage, width)
    const durations = () =>
      ownerPage.getByRole(panel, { name: 'Scheda' }).evaluate((element) =>
        [
          element,
          ...element.querySelectorAll('*'),
          element.parentElement ?? element,
        ]
          .map((node) => getComputedStyle(node))
          .filter(
            (style) =>
              style.transitionDuration.includes('0.28s') &&
              style.transitionProperty !== 'none',
          )
          .map((style) => style.transitionDuration),
      )

    await row(ownerPage, 'Scheda').click()
    expect(await durations()).not.toEqual([])

    await ownerPage.emulateMedia({ reducedMotion: 'reduce' })
    expect(await durations()).toEqual([])
  })
}

for (const width of [320, 390, 768, 1024]) {
  test(`nothing scrolls sideways at ${String(width)}px`, async ({
    ownerPage,
  }) => {
    await openParts(ownerPage, width)
    expect(await findViolations(ownerPage)).toEqual([])
    expect(await findSidewaysScroll(ownerPage)).toEqual([])

    await row(ownerPage, 'Scheda').click()
    await ownerPage.getByRole('heading', { name: 'Scheda' }).waitFor()
    expect(await findSidewaysScroll(ownerPage)).toEqual([])
  })
}
