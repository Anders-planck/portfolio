import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

import { openProjectSection, settleAnimations } from './cms-editor'
import { removeProject } from './cms-project-rows'
import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

// The local backend answers with a fake model (AI_PROVIDER=fake, ADR 0011):
// it proposes "Proposta dell’assistente: " and the text it was given, so no
// run here reaches a real provider. The tests create and delete a project
// draft and publish nothing; they run one after another.
test.describe.configure({ mode: 'serial' })

async function createProject(page: Page, title: string, subtitle: string) {
  await page.goto('/cms/progetti')
  await page.getByRole('button', { name: 'Nuovo progetto' }).click()
  await expect(page).toHaveURL(/\/cms\/progetti\/p-/)
  await openProjectSection(page, 'Scheda')
  await page.getByLabel('Titolo', { exact: true }).fill(title)
  await page.getByLabel('Sottotitolo', { exact: true }).fill(subtitle)
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
}

async function deleteProject(page: Page, title: string) {
  await page.goto('/cms/progetti')
  await removeProject(page, title)
  await expect(
    page.getByRole('link', { name: title, exact: true }),
  ).toHaveCount(0)
}

test('a proposal is asked for, read, accepted into the draft and taken back', async ({
  ownerPage,
}) => {
  const word = createUniqueWord()
  const title = `Prova AI ${word}`
  const subtitle = `Un modulo ${word}`
  await createProject(ownerPage, title, subtitle)

  await ownerPage.getByRole('button', { name: 'Riscrivi' }).click()

  const proposal = `Proposta dell’assistente: ${subtitle}`
  // The screen reader's copy of the text is in the page for a moment too.
  await expect(
    ownerPage.getByText(proposal, { exact: true }).first(),
  ).toBeVisible()
  await expect(ownerPage.getByText('propone · decidi tu')).toBeVisible()
  await expect(ownerPage.getByText(/sonnet-5-5 · costo stimato/)).toBeVisible()
  await settleAnimations(ownerPage)
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])

  await ownerPage.getByRole('button', { name: 'Accetta' }).click()
  await expect(
    ownerPage.getByLabel('Sottotitolo', { exact: true }),
  ).toHaveValue(proposal)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()

  await ownerPage
    .getByRole('button', { name: 'Annulla l’accettazione' })
    .click()
  await expect(
    ownerPage.getByLabel('Sottotitolo', { exact: true }),
  ).toHaveValue(subtitle)

  await ownerPage.getByRole('button', { name: 'Rifiuta' }).click()
  await ownerPage.getByLabel('Perché la rifiuti?').fill('Preferisco il mio')
  await ownerPage.getByRole('button', { name: 'Conferma il rifiuto' }).click()
  await expect(
    ownerPage.getByText('Rifiutata: Preferisco il mio'),
  ).toBeVisible()

  await deleteProject(ownerPage, title)
})

test('a reserved project is never sent to the assistant', async ({
  ownerPage,
}) => {
  const word = createUniqueWord()
  const title = `Riservato AI ${word}`
  await createProject(ownerPage, title, `Un testo ${word}`)
  await ownerPage.getByRole('switch', { name: 'Progetto riservato' }).click()
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()

  await ownerPage.getByRole('button', { name: 'Riscrivi' }).click()

  await expect(
    ownerPage
      .getByRole('complementary', { name: 'Scheda' })
      .getByText(/Questo progetto è riservato: il suo testo non esce/),
  ).toBeVisible()

  await deleteProject(ownerPage, title)
})

/** Accepts the proposal for a field, then types one letter after it. */
async function applyThenType(page: Page, field: Locator, modes: Locator) {
  // The assistant reads the saved text: the one on screen has to be it.
  await page.waitForLoadState('networkidle')
  const before = await field.inputValue()
  await modes.getByRole('button').first().click()
  await page.getByRole('button', { name: 'Accetta', exact: true }).click()
  await expect(field).not.toHaveValue(before)
  const applied = await field.inputValue()
  await field.evaluate((element: HTMLTextAreaElement) => {
    element.focus()
    element.setSelectionRange(element.value.length, element.value.length)
  })
  await page.keyboard.type('!')
  await expect(field).toHaveValue(`${applied}!`)
  await field.blur()
  // The save and what the server answers leave the letter where it is.
  await page.waitForLoadState('networkidle')
  await expect(field).toHaveValue(`${applied}!`)
}

test('what the assistant applies stays under the next letter', async ({
  ownerPage,
}) => {
  // Eight fields, a page load each.
  test.slow()
  const word = createUniqueWord()
  const title = `Lettera AI ${word}`
  await createProject(ownerPage, title, `Un modulo ${word}`)
  const editorUrl = ownerPage.url()
  const modes = ownerPage.getByRole('group', { name: 'Cosa vuoi chiedere' })
  const fields = [
    ['Scheda', ['Sottotitolo']],
    ['Problema', ['Il problema']],
    ['AI', ['AI nello sviluppo', 'AI nel prodotto']],
    // Not the SEO title: the fake's proposal is its prefix and the project's
    // texts, longer than a title may be. `seo-fields.test.tsx` covers it.
    ['SEO', ['Descrizione per i motori di ricerca']],
  ] as const
  for (const [section, labels] of fields) {
    for (const [index, label] of labels.entries()) {
      // Afresh, so one proposal at a time is on the page.
      await ownerPage.goto(editorUrl)
      await openProjectSection(ownerPage, section)
      const field = ownerPage.getByLabel(label, { exact: true })
      if ((await field.inputValue()) === '') {
        await field.fill(`Testo ${word}`)
        await expect(
          ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
        ).toBeVisible()
      }
      await applyThenType(
        ownerPage,
        field,
        section === 'SEO' ? modes.nth(1) : modes.nth(index),
      )
    }
  }

  await ownerPage.goto('/cms/traduzioni')
  await ownerPage
    .getByRole('button', { name: new RegExp(`${title} in EN`) })
    .click()
  const subtitle = ownerPage.getByRole('region', {
    name: 'Sottotitolo',
    exact: true,
  })
  const english = subtitle.getByRole('textbox', { name: 'Inglese' })
  await english.focus()
  await applyThenType(
    ownerPage,
    english,
    subtitle.getByRole('group', { name: 'Cosa vuoi chiedere' }),
  )
  await deleteProject(ownerPage, title)

  await ownerPage.goto('/cms/note')
  await ownerPage.getByRole('button', { name: 'Nuova nota' }).click()
  const noteTitle = ownerPage.getByLabel('Titolo', { exact: true })
  // A title is proposed from the note's text.
  await ownerPage.getByLabel('Testo in Markdown').fill(`Testo ${word}`)
  await noteTitle.fill(`Nota ${word}`)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  await ownerPage.getByRole('button', { name: 'Impostazioni' }).click()
  await applyThenType(ownerPage, noteTitle, modes)
})
