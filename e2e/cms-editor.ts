import type { Locator, Page } from '@playwright/test'

/** Opens a section of the project editor; returns its panel. */
export async function openProjectSection(
  page: Page,
  name: string,
): Promise<Locator> {
  await page
    .getByRole('list', { name: 'Sezioni del progetto' })
    .getByRole('button', { name: new RegExp(`^${name}`) })
    .click()
  return page.getByRole('complementary', { name, exact: true })
}

/** Waits for the panel to finish fading in: axe reads colours as they are. */
export async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document.getAnimations().map((animation) => animation.finished),
    ),
  )
}
