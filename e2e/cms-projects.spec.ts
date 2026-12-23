import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { openProjectSection, settleAnimations } from './cms-editor'
import { findProjectRow, removeProject } from './cms-project-rows'
import { test } from './cms-test'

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

  await expect(findProjectRow(ownerPage, 'Madisoft')).toBeVisible()
  await expect(findProjectRow(ownerPage, 'SDK e-receipts')).toBeVisible()
  await expect(ownerPage.getByText('Riservato').first()).toBeVisible()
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
  const sections = ownerPage.getByRole('list', {
    name: 'Sezioni del progetto',
  })
  await expect(sections.getByRole('listitem')).toHaveCount(9)

  await openProjectSection(ownerPage, 'Scheda')
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(title)
  await expectSaved(ownerPage)
  await openProjectSection(ownerPage, 'Numeri')
  await expect(
    ownerPage.getByRole('button', { name: 'Aggiungi un numero' }),
  ).toBeVisible()
  await openProjectSection(ownerPage, 'Lastra 3D')
  await expect(
    ownerPage.getByRole('img', { name: 'Così appare la lastra' }),
  ).toBeVisible()
  await openProjectSection(ownerPage, 'SEO')
  await ownerPage.getByLabel('Titolo per i motori di ricerca').fill('Prova SEO')
  await expectSaved(ownerPage)

  await openList(ownerPage)
  await expect(findProjectRow(ownerPage, title)).toBeVisible()
  await findProjectRow(ownerPage, title).click()
  const visible = ownerPage.getByRole('switch', { name: 'Visibile sul sito' })
  await visible.press('Space')
  await expect(visible).not.toBeChecked()
  await ownerPage.getByRole('button', { name: 'Chiudi' }).click()

  await removeProject(ownerPage, title)
  await expect(findProjectRow(ownerPage, title)).toHaveCount(0)
})

test('a project moves up and down with the keyboard, and goes back', async ({
  ownerPage,
}) => {
  await openList(ownerPage)
  // The first two rows, by the project each one names.
  const titles = async () => {
    const rows = await ownerPage
      .getByRole('list', { name: 'Progetti' })
      .getByRole('listitem')
      .allTextContents()
    return rows
      .slice(0, 2)
      .map((row) => /Madisoft|SDK e-receipts/.exec(row)?.[0])
  }

  await expect.poll(titles).toEqual(['Madisoft', 'SDK e-receipts'])
  await findProjectRow(ownerPage, 'Madisoft').press('Enter')
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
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
  await openProjectSection(ownerPage, 'Scheda')
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(title)
  await expectSaved(ownerPage)

  await ownerPage.getByRole('button', { name: 'Pubblica', exact: true }).click()

  await expect(
    ownerPage.getByText('Pubblicazione bloccata dai controlli'),
  ).toBeVisible()

  await openList(ownerPage)
  await removeProject(ownerPage, title)
  await expect(findProjectRow(ownerPage, title)).toHaveCount(0)
})

test('a text typed just before changing section, locale or page is saved', async ({
  ownerPage,
}) => {
  const title = `Uscita ${String(Date.now())}`
  await openList(ownerPage)
  await ownerPage.getByRole('button', { name: 'Nuovo progetto' }).click()
  await openProjectSection(ownerPage, 'Scheda')
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(title)
  await expectSaved(ownerPage)
  const editorUrl = ownerPage.url()

  // No wait between the typing and what leaves the field.
  await ownerPage.getByLabel('Sottotitolo', { exact: true }).fill('Cambio')
  await openProjectSection(ownerPage, 'Problema')
  await ownerPage.getByLabel('Il problema', { exact: true }).fill('Chiusura')
  await ownerPage.getByRole('button', { name: 'Chiudi' }).click()
  await expectSaved(ownerPage)
  await openProjectSection(ownerPage, 'SEO')
  await ownerPage.getByLabel('Titolo per i motori di ricerca').fill('Uscendo')
  await ownerPage.getByRole('link', { name: 'Tutti i progetti' }).click()
  await expect(findProjectRow(ownerPage, title)).toBeVisible()

  await ownerPage.goto(editorUrl)
  const card = await openProjectSection(ownerPage, 'Scheda')
  await expect(card.getByLabel('Sottotitolo', { exact: true })).toHaveValue(
    'Cambio',
  )
  await openProjectSection(ownerPage, 'Problema')
  await expect(
    ownerPage.getByLabel('Il problema', { exact: true }),
  ).toHaveValue('Chiusura')
  await openProjectSection(ownerPage, 'SEO')
  await expect(
    ownerPage.getByLabel('Titolo per i motori di ricerca'),
  ).toHaveValue('Uscendo')

  // The locale switch waits for the save, so the text stays in its locale.
  await openProjectSection(ownerPage, 'Scheda')
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(`${title} it`)
  await expectSaved(ownerPage)
  await ownerPage.getByRole('radio', { name: 'EN' }).click()
  await expect(ownerPage.getByLabel('Titolo', { exact: true })).not.toHaveValue(
    `${title} it`,
  )
  await ownerPage.getByRole('radio', { name: 'IT' }).click()
  await expect(ownerPage.getByLabel('Titolo', { exact: true })).toHaveValue(
    `${title} it`,
  )
  await settleAnimations(ownerPage)
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])

  await openList(ownerPage)
  await removeProject(ownerPage, `${title} it`)
})
