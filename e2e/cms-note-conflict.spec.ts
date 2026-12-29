import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

const savedStatus = (page: Page) =>
  page.getByRole('status').filter({ hasText: 'Salvato ·' })

const takeTheirs = (page: Page) =>
  page.getByRole('button', { name: 'Prendi l’altro' })

test('a summary typed in two tabs at once keeps both texts until one is chosen', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms/note')
  await ownerPage.getByRole('button', { name: 'Nuova nota' }).click()
  await ownerPage
    .getByLabel('Titolo', { exact: true })
    .fill(`Nota in due schede ${createUniqueWord()}`)
  await expect(savedStatus(ownerPage)).toBeVisible()
  const otherTab = await ownerPage.context().newPage()
  await otherTab.goto(ownerPage.url())
  const tabs = [
    { page: otherTab, text: 'Dall’altra scheda.' },
    { page: ownerPage, text: 'Da questa scheda.' },
  ]

  // Both typed before either save lands: whichever saves second is paused.
  for (const { page, text } of tabs) {
    await page.getByLabel('Sintesi').fill(text)
  }
  await expect
    .poll(async () => {
      const counts = await Promise.all(
        tabs.map(({ page }) => takeTheirs(page).count()),
      )
      return counts.reduce((sum, count) => sum + count, 0)
    })
    .toBe(1)
  const pausedIndex = (await takeTheirs(otherTab).count()) === 1 ? 0 : 1
  const paused = tabs[pausedIndex]
  const saved = tabs[1 - pausedIndex]
  if (paused === undefined || saved === undefined) {
    throw new Error('Expected two tabs')
  }

  await expect(paused.page.getByLabel('Sintesi')).toHaveValue(paused.text)
  await expect(
    paused.page.getByText(`Lì dice: «${saved.text}»`, { exact: false }),
  ).toBeVisible()
  await expect(
    paused.page.getByText('In pausa: scegli quale sintesi tenere'),
  ).toBeVisible()
  await paused.page.getByRole('button', { name: 'Tieni il mio' }).click()
  await expect(savedStatus(paused.page)).toBeVisible()
  await expect(saved.page.getByLabel('Sintesi')).toHaveValue(paused.text)
})
