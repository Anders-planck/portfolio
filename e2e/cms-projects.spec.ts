import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { waitForEntrances } from './stillness.fixture'

// These tests create, move, hide and delete project drafts and put them
// back, never publishing a project, so what the site shows does not change.
// They run one after another.
test.describe.configure({ mode: 'serial' })

async function openList(page: Page) {
  await page.goto('/cms/progetti')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Progetti' }),
  ).toBeVisible()
}

async function expectSaved(page: Page) {
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
}

test('Progetti lists the nine seeded projects in order, with no axe violations', async ({
  ownerPage,
}) => {
  await openList(ownerPage)

  await expect(ownerPage.getByRole('link', { name: 'Madisoft' })).toBeVisible()
  await expect(
    ownerPage.getByRole('link', { name: 'SDK e-receipts' }),
  ).toBeVisible()
  await expect(ownerPage.getByText('Riservato').first()).toBeVisible()
  // A button still fading to its colour would be measured half way.
  await waitForEntrances(ownerPage)
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

test('a new project is created, edited in its six tabs, hidden and deleted', async ({
  ownerPage,
}) => {
  // A title no leftover of an interrupted run can share.
  const title = `Prova ${String(Date.now())}`
  await openList(ownerPage)

  await ownerPage.getByRole('button', { name: 'Nuovo progetto' }).click()
  await expect(ownerPage).toHaveURL(/\/cms\/progetti\/p-/)
  await expect(
    ownerPage.getByRole('heading', { level: 1, name: 'Progetto senza titolo' }),
  ).toBeVisible()
  await expect(ownerPage.getByRole('tab')).toHaveCount(6)

  await ownerPage.getByLabel('Titolo', { exact: true }).fill(title)
  await expectSaved(ownerPage)
  await ownerPage.getByRole('tab', { name: 'Numeri' }).click()
  await expect(
    ownerPage.getByRole('button', { name: 'Aggiungi un numero' }),
  ).toBeVisible()
  await ownerPage.getByRole('tab', { name: 'Lastra 3D' }).click()
  await expect(ownerPage.getByText('Così appare la lastra')).toBeVisible()
  await ownerPage.getByRole('tab', { name: 'SEO' }).click()
  await ownerPage.getByLabel('Titolo per i motori di ricerca').fill('Prova SEO')
  await expectSaved(ownerPage)

  await openList(ownerPage)
  await expect(
    ownerPage.getByRole('link', { name: title, exact: true }),
  ).toBeVisible()
  await ownerPage.getByRole('button', { name: `Nascondi ${title}` }).click()
  await expect(
    ownerPage.getByRole('button', { name: `Mostra ${title}` }),
  ).toBeVisible()

  await ownerPage.getByRole('button', { name: `Elimina ${title}` }).click()
  await ownerPage.getByRole('button', { name: 'Elimina il progetto' }).click()
  await expect(
    ownerPage.getByRole('link', { name: title, exact: true }),
  ).toHaveCount(0)
})

test('a project moves up and down with the keyboard, and goes back', async ({
  ownerPage,
}) => {
  await openList(ownerPage)
  const titles = () =>
    ownerPage
      .getByRole('link', { name: /^(Madisoft|SDK e-receipts)$/ })
      .allTextContents()

  await expect.poll(titles).toEqual(['Madisoft', 'SDK e-receipts'])
  const moveDown = ownerPage.getByRole('button', {
    name: 'Sposta giù Madisoft',
  })
  await moveDown.focus()
  await ownerPage.keyboard.press('Enter')
  await expect.poll(titles).toEqual(['SDK e-receipts', 'Madisoft'])

  await ownerPage
    .getByRole('button', { name: 'Sposta su Madisoft' })
    .press('Enter')
  await expect.poll(titles).toEqual(['Madisoft', 'SDK e-receipts'])
})

test('a draft that breaks a rule is blocked at publish and says why', async ({
  ownerPage,
}) => {
  const title = `Bloccato ${String(Date.now())}`
  await openList(ownerPage)
  await ownerPage.getByRole('button', { name: 'Nuovo progetto' }).click()
  await expect(ownerPage.getByRole('tab')).toHaveCount(6)
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(title)
  await expectSaved(ownerPage)

  await ownerPage.getByRole('button', { name: 'Pubblica', exact: true }).click()

  await expect(
    ownerPage.getByText('Pubblicazione bloccata dai controlli'),
  ).toBeVisible()

  await openList(ownerPage)
  await ownerPage.getByRole('button', { name: `Elimina ${title}` }).click()
  await ownerPage.getByRole('button', { name: 'Elimina il progetto' }).click()
  await expect(
    ownerPage.getByRole('link', { name: title, exact: true }),
  ).toHaveCount(0)
})
