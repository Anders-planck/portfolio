import { expect, type Page, test } from '@playwright/test'

import { openFromHeader, PHONE } from './visual/phone-board'

/** The two menus of the phone header (issue 29). */
test.use(PHONE)

const MENU_BUTTON = 'Apri il menu'
const LANGUAGE_BUTTON = 'Lingua: IT'

const open = async (page: Page, name: string) => {
  await page.goto('/')
  await openFromHeader(page, name)
  await expect(page.getByRole('menu')).toBeVisible()
}

test('the open menu is named for what it lists', async ({ page }) => {
  await open(page, MENU_BUTTON)
  await expect(page.getByRole('menu')).toHaveAccessibleName('Principale')
})

for (const name of [MENU_BUTTON, LANGUAGE_BUTTON]) {
  const button = (page: Page) =>
    page.getByRole('banner').getByRole('button', {
      name: name === MENU_BUTTON ? /il menu$/ : LANGUAGE_BUTTON,
    })

  test(`Escape closes "${name}" and gives the button the focus back`, async ({
    page,
  }) => {
    await open(page, name)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(button(page)).toBeFocused()
  })

  test(`a tap outside closes "${name}"`, async ({ page }) => {
    await open(page, name)
    await page.mouse.click(20, 700)
    await expect(page.getByRole('menu')).toBeHidden()
  })
}

for (const [first, second] of [
  [MENU_BUTTON, LANGUAGE_BUTTON],
  [LANGUAGE_BUTTON, MENU_BUTTON],
] as const) {
  test(`opening "${second}" closes "${first}"`, async ({ page }) => {
    await open(page, first)
    await openFromHeader(page, second)
    await expect(page.getByRole('menu')).toHaveCount(1)
  })
}
