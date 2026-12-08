import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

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
  await page.getByLabel('Titolo', { exact: true }).fill(title)
  await page.getByLabel('Sottotitolo', { exact: true }).fill(subtitle)
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
}

async function deleteProject(page: Page, title: string) {
  await page.goto('/cms/progetti')
  await page.getByRole('button', { name: `Elimina ${title}` }).click()
  await page.getByRole('button', { name: 'Elimina il progetto' }).click()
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
  // The project form's own heading levels (Scheda's links) are not under test.
  expect(
    (
      await new AxeBuilder({ page: ownerPage })
        .disableRules(['heading-order'])
        .analyze()
    ).violations,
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
      .getByRole('tabpanel')
      .getByText(/Questo progetto è riservato: il suo testo non esce/),
  ).toBeVisible()

  await deleteProject(ownerPage, title)
})
