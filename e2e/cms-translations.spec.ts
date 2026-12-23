import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import {
  openNotePublication,
  openNoteSettings,
  openProjectSection,
} from './cms-editor'
import { removeProject } from './cms-project-rows'
import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

// These tests translate a project draft they create and delete, add a
// glossary term they remove, and publish one new note (like notes.spec.ts), so
// what the site shows changes only by a note with a unique title. They run one
// after another.
test.describe.configure({ mode: 'serial' })

async function openTranslations(page: Page) {
  await page.goto('/cms/traduzioni')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Traduzioni' }),
  ).toBeVisible()
}

/** The English of one field, in the open document's panel. */
function englishOf(page: Page, field: string) {
  return page
    .getByRole('region', { name: field, exact: true })
    .getByRole('textbox', { name: 'Inglese' })
}

async function openGlossary(page: Page) {
  await page.getByRole('button', { name: /Glossario del sito/ }).click()
  await expect(
    page.getByRole('heading', { level: 2, name: 'Glossario del sito' }),
  ).toBeVisible()
}

/** Creates a project draft titled `title` in Italian; returns its editor URL. */
async function createProject(page: Page, title: string) {
  await page.goto('/cms/progetti')
  await page.getByRole('button', { name: 'Nuovo progetto' }).click()
  await expect(page).toHaveURL(/\/cms\/progetti\/p-/)
  await openProjectSection(page, 'Scheda')
  await page.getByLabel('Titolo', { exact: true }).fill(title)
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  return page.url()
}

async function deleteProject(page: Page, title: string) {
  await page.goto('/cms/progetti')
  await removeProject(page, title)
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
  await openGlossary(ownerPage)
  await expect(ownerPage.getByText('Non tradurre').first()).toBeVisible()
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
    .getByRole('button', { name: new RegExp(`${title} in EN: Manca`) })
    .click()
  await expect(
    ownerPage.getByRole('heading', {
      level: 2,
      name: `${title} · EN`,
    }),
  ).toBeVisible()
  await expect(
    ownerPage.getByRole('region', { name: 'Titolo', exact: true }),
  ).toContainText(title)

  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])

  const english = englishOf(ownerPage, 'Titolo')
  await english.fill(`Trial ${word}`)
  await english.blur()
  await expect(ownerPage.getByText('Salvato', { exact: true })).toBeVisible()
  await expect(ownerPage.getByText('Da rivedere').first()).toBeVisible()

  // Reloading shows what was saved, still to review.
  await openTranslations(ownerPage)
  await ownerPage
    .getByRole('button', { name: new RegExp(`${title} in EN`) })
    .click()
  await expect(englishOf(ownerPage, 'Titolo')).toHaveValue(`Trial ${word}`)

  await ownerPage
    .getByRole('button', { name: 'Segna come rivista: Titolo' })
    .click()
  await expect(
    ownerPage.getByRole('button', {
      name: new RegExp(`${title} in EN: Rivista`),
    }),
  ).toBeVisible()

  // The Italian changes: the English no longer matches it.
  await ownerPage.goto(editorUrl)
  await openProjectSection(ownerPage, 'Scheda')
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(`${title} bis`)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  await openTranslations(ownerPage)
  await expect(
    ownerPage.getByRole('button', {
      name: new RegExp(`${title} bis in EN: Da aggiornare`),
    }),
  ).toBeVisible()

  await deleteProject(ownerPage, `${title} bis`)
})

test('a glossary term is added, shown with its rule and removed', async ({
  ownerPage,
}) => {
  const term = `termine${createUniqueWord()}`
  await openTranslations(ownerPage)
  await openGlossary(ownerPage)

  await ownerPage.getByLabel('Termine', { exact: true }).fill(term)
  await ownerPage.getByRole('button', { name: 'Aggiungi al glossario' }).click()
  await expect(ownerPage.getByText('Termine salvato.')).toBeVisible()
  await expect(
    ownerPage.getByRole('listitem').filter({ hasText: term }),
  ).toBeVisible()

  await ownerPage.getByRole('button', { name: `Rimuovi ${term}` }).click()
  await expect(
    ownerPage.getByRole('listitem').filter({ hasText: term }),
  ).toHaveCount(0)
})

test('one field translated and published shows English for it and Italian for the rest, with the notice', async ({
  ownerPage,
}) => {
  const word = createUniqueWord()
  const title = `Nota parziale ${word}`
  const summary = `Una sintesi ${word}.`
  const english = `Partial note ${word}`

  await ownerPage.goto('/cms/note')
  await ownerPage.getByRole('button', { name: 'Nuova nota' }).click()
  await expect(ownerPage).toHaveURL(/\/cms\/note\/.+/)
  const editorUrl = ownerPage.url()
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(title)
  await ownerPage.getByLabel('Sintesi').fill(summary)
  await ownerPage.getByLabel('Testo in Markdown').fill('Il testo italiano.')
  await openNoteSettings(ownerPage)
  await ownerPage.getByLabel('Slug', { exact: true }).fill(`parziale-${word}`)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()

  // Only the title is translated: the summary and the body stay unwritten.
  await openTranslations(ownerPage)
  await ownerPage
    .getByRole('button', { name: new RegExp(`${title} in EN`) })
    .click()
  const field = englishOf(ownerPage, 'Titolo')
  await field.fill(english)
  await field.blur()
  await expect(ownerPage.getByText('Salvato', { exact: true })).toBeVisible()

  await ownerPage.goto(editorUrl)
  await openNotePublication(ownerPage)
  await ownerPage.getByRole('button', { name: 'Pubblica ora' }).click()
  await expect(
    ownerPage.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()

  await ownerPage.goto(`/en/note/parziale-${word}`)
  await expect(
    ownerPage.getByRole('heading', { level: 1, name: english }),
  ).toBeVisible()
  await expect(ownerPage.getByText('Il testo italiano.')).toBeVisible()
  await expect(
    ownerPage.getByText(
      'This page is not translated yet: you are reading it in Italiano.',
    ),
  ).toBeVisible()
  // The summary reads in the list; a note's own page opens on its text.
  await ownerPage.goto('/en/note')
  await expect(
    ownerPage.getByRole('listitem').filter({ hasText: english }),
  ).toContainText(summary)
})
