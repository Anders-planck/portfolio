import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

// Publishing steps and the Profile's header changes what Percorso shows, so
// these tests run one after another, in their own Playwright project after
// the specs that read Percorso. They put it back as it was.
test.describe.configure({ mode: 'serial' })

const PERCORSO_TITLE = 'Da Ferrara, un passo alla volta.'
const MADISOFT = 'Software Engineer · Madisoft'
const A_CUBE = 'Full Stack Developer · A-Cube'
const A_CUBE_NOTE = 'I primi mesi in parallelo alla triennale.'

async function openProfile(page: Page) {
  await page.goto('/cms/profilo')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Profilo' }),
  ).toBeVisible()
  await expect(
    page.getByRole('list', { name: 'Tappe del percorso' }),
  ).toBeVisible()
}

function findStep(page: Page, title: string) {
  return page.getByRole('region', { name: `Tappa · ${title}` })
}

async function expectSaved(scope: Page | ReturnType<Page['locator']>) {
  await expect(
    scope.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
}

async function publish(scope: Page | ReturnType<Page['locator']>) {
  await scope.getByRole('button', { name: 'Pubblica' }).click()
  await expect(
    scope.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
}

async function publishStepNote(page: Page, note: string) {
  await openProfile(page)
  await page.getByRole('button', { name: `Modifica ${A_CUBE}` }).click()
  const step = findStep(page, A_CUBE)
  await step.getByLabel('Una riga sotto il ruolo').fill(note)
  await expectSaved(step)
  await publish(step)
}

async function readPercorsoHtml(page: Page) {
  const response = await page.request.get('/percorso')
  return response.text()
}

test('Profilo lists the steps in face order, with no axe violations', async ({
  ownerPage,
}) => {
  await openProfile(ownerPage)

  const steps = ownerPage
    .getByRole('list', { name: 'Tappe del percorso' })
    .getByRole('listitem')
  await expect(steps).toHaveCount(4)
  await expect(steps.first()).toContainText(MADISOFT)
  await expect(steps.first()).toContainText('Faccia 1')

  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

test('a step swaps faces with its neighbour with the keyboard, and the pair is published together', async ({
  ownerPage,
}) => {
  await openProfile(ownerPage)

  await ownerPage
    .getByRole('button', {
      name: `Scambia la faccia di ${MADISOFT} con la tappa sotto`,
    })
    .focus()
  await ownerPage.keyboard.press('Enter')
  await expect(
    ownerPage.getByText(
      `${MADISOFT}: ora sulla faccia 2, scambiata con ${A_CUBE}`,
    ),
  ).toBeVisible()
  await ownerPage
    .getByRole('button', { name: 'Pubblica le due tappe', exact: true })
    .click()
  await expect(
    ownerPage.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()

  // Swap back, and publish the pair again: Percorso is as it was.
  await ownerPage
    .getByRole('button', {
      name: `Scambia la faccia di ${MADISOFT} con la tappa sopra`,
    })
    .focus()
  await ownerPage.keyboard.press('Enter')
  await expect(
    ownerPage.getByText(
      `${MADISOFT}: ora sulla faccia 1, scambiata con ${A_CUBE}`,
    ),
  ).toBeVisible()
  await ownerPage
    .getByRole('button', { name: 'Pubblica le due tappe', exact: true })
    .click()
  await expect(
    ownerPage.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
})

test('a step edit stays off Percorso until it is published, then shows there', async ({
  ownerPage,
}) => {
  const note = `Una nota ${createUniqueWord()}.`
  await openProfile(ownerPage)
  await ownerPage.getByRole('button', { name: `Modifica ${A_CUBE}` }).click()
  const step = findStep(ownerPage, A_CUBE)
  await step.getByLabel('Una riga sotto il ruolo').fill(note)
  await expectSaved(step)

  expect(await readPercorsoHtml(ownerPage)).not.toContain(note)

  await publish(step)
  expect(await readPercorsoHtml(ownerPage)).toContain(note)

  // Put Percorso back as it was.
  await publishStepNote(ownerPage, A_CUBE_NOTE)
  expect(await readPercorsoHtml(ownerPage)).not.toContain(note)
})

test('the header of Percorso is edited in the Profile and published from there', async ({
  ownerPage,
}) => {
  const title = `Da Ferrara ${createUniqueWord()}.`
  await openProfile(ownerPage)
  await ownerPage.getByLabel('Titolo di Percorso').fill(title)
  await expectSaved(ownerPage)
  await publish(ownerPage)

  await ownerPage.goto('/percorso')
  await expect(
    ownerPage.getByRole('heading', { level: 1, name: title }),
  ).toBeVisible()

  // Put Percorso back as it was.
  await openProfile(ownerPage)
  await ownerPage.getByLabel('Titolo di Percorso').fill(PERCORSO_TITLE)
  await expectSaved(ownerPage)
  await publish(ownerPage)
})

test('a figure typed into a bullet instead of a metric is refused at publish', async ({
  ownerPage,
}) => {
  await openProfile(ownerPage)
  await ownerPage.getByRole('button', { name: `Modifica ${A_CUBE}` }).click()
  const step = findStep(ownerPage, A_CUBE)
  const bullets = step.getByLabel('Cosa ho fatto, uno per riga')
  const original = await bullets.inputValue()
  try {
    await bullets.fill(`${original}\nHo scritto 500 righe a mano`)
    await expectSaved(step)
    await step.getByRole('button', { name: 'Pubblica' }).click()
    await expect(
      step.getByText('Pubblicazione bloccata dai controlli'),
    ).toBeVisible()
  } finally {
    // Put the draft back as it was, whatever the outcome.
    await bullets.fill(original)
    await expectSaved(step)
  }
})
