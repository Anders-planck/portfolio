import type { Page } from '@playwright/test'

/** A project's row in the CMS list, by its title. */
export function findProjectRow(page: Page, title: string) {
  return page
    .getByRole('list', { name: 'Progetti' })
    .getByRole('button', { name: new RegExp(title) })
}

/** Opens a project's row and deletes it from its panel. */
export async function removeProject(page: Page, title: string) {
  await findProjectRow(page, title).click()
  await page.getByRole('button', { name: `Elimina ${title}` }).click()
  await page.getByRole('button', { name: 'Elimina il progetto' }).click()
}
