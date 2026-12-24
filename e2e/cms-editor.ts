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

/**
 * Waits for the panel to finish fading in: axe reads colours as they are.
 * A transition the page interrupts (a row's background as the choice moves)
 * is cancelled by the browser and its `finished` rejects: it counts as
 * settled, and whatever replaced it is waited for in turn.
 */
export async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const running = () =>
      document
        .getAnimations()
        .filter((animation) => animation.playState === 'running')
    for (let now = running(); now.length > 0; now = running()) {
      await Promise.allSettled(now.map((animation) => animation.finished))
    }
  })
}

/** Opens the note editor's settings (slug, topic, linked projects). */
export async function openNoteSettings(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Impostazioni', exact: true }).click()
  return page.getByRole('complementary', { name: 'Impostazioni' })
}

/** Opens the note editor's publication panel (checks, publish, schedule). */
export async function openNotePublication(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Pubblica', exact: true }).click()
  return page.getByRole('complementary', { name: 'Pubblicazione' })
}
