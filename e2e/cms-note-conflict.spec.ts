import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

const savedStatus = (page: Page) =>
  page.getByRole('status').filter({ hasText: 'Salvato ·' })

const takeTheirs = (page: Page) =>
  page.getByRole('button', { name: 'Prendi l’altro' })

/**
 * A note open in two tabs, its summary typed in both before either save
 * lands: whichever saves second is paused, with its conflict notice.
 */
async function openConflict(ownerPage: Page) {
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
  return { paused, saved }
}

test('a summary typed in two tabs at once keeps both texts until one is chosen', async ({
  ownerPage,
}) => {
  const { paused, saved } = await openConflict(ownerPage)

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

const askToLeave = (page: Page) =>
  page.getByRole('dialog', { name: 'Uscire senza salvare?' })

test('with a conflict open another page asks first; «Resta» keeps the editor', async ({
  ownerPage,
}) => {
  const { paused } = await openConflict(ownerPage)
  const noteUrl = paused.page.url()

  await paused.page.getByRole('link', { name: 'Media' }).click()
  await askToLeave(paused.page).getByRole('button', { name: 'Resta' }).click()

  await expect(askToLeave(paused.page)).toBeHidden()
  await expect(paused.page).toHaveURL(noteUrl)
  await expect(paused.page.getByLabel('Sintesi')).toHaveValue(paused.text)
})

test('with a conflict open «Esci senza salvare» goes to the other page', async ({
  ownerPage,
}) => {
  const { paused } = await openConflict(ownerPage)

  await paused.page.getByRole('link', { name: 'Media' }).click()
  await askToLeave(paused.page)
    .getByRole('button', { name: 'Esci senza salvare' })
    .click()

  await expect(paused.page).toHaveURL(/\/cms\/media$/)
})

test('with a conflict open the browser asks before the tab closes', async ({
  ownerPage,
}) => {
  const { paused } = await openConflict(ownerPage)
  const asked = paused.page.waitForEvent('dialog')

  await paused.page.close({ runBeforeUnload: true })

  const dialog = await asked
  expect(dialog.type()).toBe('beforeunload')
  await dialog.dismiss()
  await expect(paused.page.getByLabel('Sintesi')).toHaveValue(paused.text)
})

test('a conflict left in IT still asks from EN, before another page and the tab closing', async ({
  ownerPage,
}) => {
  const { paused } = await openConflict(ownerPage)
  const noteUrl = paused.page.url()
  await paused.page.getByRole('radio', { name: 'EN' }).click()
  await expect(
    paused.page.getByRole('radio', { name: 'EN', checked: true }),
  ).toBeVisible()

  await paused.page.getByRole('link', { name: 'Media' }).click()
  await askToLeave(paused.page).getByRole('button', { name: 'Resta' }).click()
  await expect(paused.page).toHaveURL(noteUrl)

  const asked = paused.page.waitForEvent('dialog')
  await paused.page.close({ runBeforeUnload: true })
  const dialog = await asked
  expect(dialog.type()).toBe('beforeunload')
  await dialog.dismiss()
})
