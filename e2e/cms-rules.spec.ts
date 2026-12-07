import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'

const IMAGE_WEIGHT_SWITCH = 'Attivo: Immagini troppo pesanti'

test('the owner opens Regole from the Qualità group', async ({ ownerPage }) => {
  await ownerPage.goto('/cms')
  await ownerPage.getByRole('link', { name: 'Regole di pubblicazione' }).click()

  await expect(
    ownerPage.getByRole('heading', {
      level: 1,
      name: 'Regole di pubblicazione',
    }),
  ).toBeVisible()
  await expect(ownerPage).toHaveURL(/\/cms\/regole$/)
  // Always-on checks are text, not toggles (resolution 18).
  await expect(ownerPage.getByText('Blocca · sempre attivo')).toHaveCount(3)
  await expect(ownerPage.getByLabel('Termine')).toHaveAttribute(
    'type',
    'password',
  )
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

/** The image-weight switch, after Regole has loaded. */
async function openImageWeightSwitch(page: Page) {
  await page.goto('/cms/regole')
  const imageWeight = page.getByRole('switch', { name: IMAGE_WEIGHT_SWITCH })
  await expect(imageWeight).toBeVisible()
  return imageWeight
}

/** Clicks the switch, then reloads until the backend has the new state. */
async function switchImageWeight(page: Page, isEnabled: boolean) {
  const imageWeight = page.getByRole('switch', { name: IMAGE_WEIGHT_SWITCH })
  await imageWeight.click()
  await expect(imageWeight).toBeChecked({ checked: isEnabled })
  await expect(async () => {
    await expect(await openImageWeightSwitch(page)).toBeChecked({
      checked: isEnabled,
    })
  }).toPass()
}

test('a check switched in Regole stays switched after a reload', async ({
  ownerPage,
}) => {
  const wasEnabled = await (await openImageWeightSwitch(ownerPage)).isChecked()

  await switchImageWeight(ownerPage, !wasEnabled)

  // Put the check back (it only warns, so other tests never notice it).
  await switchImageWeight(ownerPage, wasEnabled)
})
