import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

// These tests translate a project draft they create and delete, and add a
// glossary term they remove; nothing is published, so what the site shows
// does not change. They run one after another.
test.describe.configure({ mode: 'serial' })

async function openTranslations(page: Page) {
  await page.goto('/cms/traduzioni')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Traduzioni' }),
  ).toBeVisible()
}

/** Creates a project draft titled `title` in Italian; returns its editor URL. */
async function createProject(page: Page, title: string) {
  await page.goto('/cms/progetti')
  await page.getByRole('button', { name: 'Nuovo progetto' }).click()
  await expect(page).toHaveURL(/\/cms\/progetti\/p-/)
  await page.getByLabel('Titolo', { exact: true }).fill(title)
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  return page.url()
}

async function deleteProject(page: Page, title: string) {
  await page.goto('/cms/progetti')
  await page.getByRole('button', { name: `Elimina ${title}` }).click()
  await page.getByRole('button', { name: 'Elimina il progetto' }).click()
  await expect(
    page.getByRole('link', { name: title, exact: true }),
  ).toHaveCount(0)
}

test('Traduzioni shows the matrix and the glossary, with no axe violations', async ({
  ownerPage,
}) => {
  await openTranslations(ownerPage)

  await expect(
    ownerPage.getByRole('table', {
      name: 'Stato delle traduzioni per contenuto',
    }),
  ).toBeVisible()
  await expect(
    ownerPage.getByRole('heading', { level: 2, name: 'Glossario del sito' }),
  ).toBeVisible()
  await expect(ownerPage.getByText('non tradurre').first()).toBeVisible()
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

test('a text is translated beside the Italian, reviewed, and goes stale when the Italian changes', async ({
  ownerPage,
}) => {
  const word = createUniqueWord()
  const title = `Prova ${word}`
  const editorUrl = await createProject(ownerPage, title)

  await openTranslations(ownerPage)
  await ownerPage
    .getByRole('button', { name: new RegExp(`${title} in EN: manca`) })
    .click()
  await expect(
    ownerPage.getByRole('heading', {
      level: 2,
      name: `Progetto · ${title} · EN`,
    }),
  ).toBeVisible()
  await expect(ownerPage.getByLabel('IT · originale · Titolo')).toHaveValue(
    title,
  )

  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])

  const english = ownerPage.getByLabel('EN · Titolo')
  await english.fill(`Trial ${word}`)
  await english.blur()
  await expect(ownerPage.getByText('Salvato', { exact: true })).toBeVisible()
  await expect(ownerPage.getByText('da rivedere').first()).toBeVisible()

  // Reloading shows what was saved, still to review.
  await openTranslations(ownerPage)
  await ownerPage
    .getByRole('button', { name: new RegExp(`${title} in EN`) })
    .click()
  await expect(ownerPage.getByLabel('EN · Titolo')).toHaveValue(`Trial ${word}`)

  await ownerPage
    .getByRole('button', { name: 'Segna come rivista: Titolo' })
    .click()
  await expect(
    ownerPage.getByRole('button', {
      name: new RegExp(`${title} in EN: rivista`),
    }),
  ).toBeVisible()

  // The Italian changes: the English no longer matches it.
  await ownerPage.goto(editorUrl)
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(`${title} bis`)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  await openTranslations(ownerPage)
  await expect(
    ownerPage.getByRole('button', {
      name: new RegExp(`${title} bis in EN: da aggiornare`),
    }),
  ).toBeVisible()

  await deleteProject(ownerPage, `${title} bis`)
})

test('a glossary term is added, shown with its rule and removed', async ({
  ownerPage,
}) => {
  const term = `termine${createUniqueWord()}`
  await openTranslations(ownerPage)

  await ownerPage.getByLabel('Termine', { exact: true }).fill(term)
  await ownerPage.getByRole('button', { name: 'Aggiungi al glossario' }).click()
  await expect(ownerPage.getByText('Termine salvato.')).toBeVisible()
  await expect(
    ownerPage.getByRole('cell', { name: term, exact: true }),
  ).toBeVisible()

  await ownerPage.getByRole('button', { name: `Rimuovi ${term}` }).click()
  await expect(
    ownerPage.getByRole('cell', { name: term, exact: true }),
  ).toHaveCount(0)
})
