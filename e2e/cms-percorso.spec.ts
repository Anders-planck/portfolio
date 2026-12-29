import AxeBuilder from '@axe-core/playwright'
import { type APIRequestContext, expect, type Page } from '@playwright/test'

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

/** A step's row in the list, by its role and company. */
function findRow(page: Page, title: string) {
  return page
    .getByRole('list', { name: 'Tappe del percorso' })
    .getByRole('button', { name: new RegExp(title) })
}

/** The open step's panel, headed by the role without the company. */
function findStep(page: Page, title: string) {
  return page.getByRole('complementary', {
    name: title.replace(/ · .*$/, ''),
  })
}

async function openStep(page: Page, title: string) {
  await findRow(page, title).click()
  return findStep(page, title)
}

async function openHeader(page: Page) {
  await page.getByRole('button', { name: /Intestazione/ }).click()
}

/** Takes a move of the open step from "Scambia faccia", by keyboard only. */
async function swapByKeyboard(page: Page, move: string) {
  await page.getByRole('button', { name: 'Scambia faccia' }).focus()
  await page.keyboard.press('Enter')
  const item = page.getByRole('menuitem', { name: move })
  await expect(item).toBeFocused()
  await page.keyboard.press('Enter')
}

/**
 * Waits for what was just typed to be saved. The header's line follows the
 * panel a render late, so right after typing it can still read the last
 * save: it has to show the edit waiting first.
 */
async function expectSaved(page: Page) {
  const saved = page.getByRole('status').filter({ hasText: 'Salvato ·' })
  await expect(saved).toHaveCount(0)
  await expect(saved).toBeVisible()
}

async function publish(
  scope: Page | ReturnType<Page['locator']>,
  button: string,
) {
  await scope.getByRole('button', { name: button, exact: true }).click()
  await expect(
    scope.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
}

async function publishStepNote(page: Page, note: string) {
  await openProfile(page)
  const step = await openStep(page, A_CUBE)
  await step.getByLabel('Una riga sotto il ruolo').fill(note)
  await expectSaved(page)
  await publish(step, 'Pubblica la tappa')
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
    .filter({ hasText: 'Faccia' })
  await expect(steps).toHaveCount(4)
  await expect(steps.first()).toContainText(MADISOFT)
  await expect(steps.first()).toContainText('Faccia 1')

  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
  const step = await openStep(ownerPage, MADISOFT)
  // Axe reads the panel's colours: not while it is still fading in.
  await expect(step).toHaveCSS('opacity', '1')
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

test('a step swaps faces with its neighbour with the keyboard, and the pair is published together', async ({
  ownerPage,
}) => {
  await openProfile(ownerPage)

  await openStep(ownerPage, MADISOFT)
  await swapByKeyboard(
    ownerPage,
    `Scambia la faccia di ${MADISOFT} con la tappa sotto`,
  )
  await expect(
    ownerPage.getByText(
      `${MADISOFT}: ora sulla faccia 2, scambiata con ${A_CUBE}`,
    ),
  ).toBeVisible()
  // The panel closed with the move: focus is back on the step that moved.
  await expect(findRow(ownerPage, MADISOFT)).toBeFocused()
  await ownerPage
    .getByRole('button', { name: 'Pubblica le due tappe', exact: true })
    .click()
  await expect(
    ownerPage.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()

  // Swap back, and publish the pair again: Percorso is as it was.
  await openStep(ownerPage, MADISOFT)
  await swapByKeyboard(
    ownerPage,
    `Scambia la faccia di ${MADISOFT} con la tappa sopra`,
  )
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

test('Escape closes the swap menu first, then the step, and focus returns', async ({
  ownerPage,
}) => {
  await openProfile(ownerPage)
  await findRow(ownerPage, MADISOFT).press('Enter')
  const panel = findStep(ownerPage, MADISOFT)
  const swap = panel.getByRole('button', { name: 'Scambia faccia' })
  await swap.press('Enter')
  await expect(ownerPage.getByRole('menu')).toBeVisible()

  await ownerPage.keyboard.press('Escape')
  await expect(ownerPage.getByRole('menu')).toBeHidden()
  await expect(panel).toBeVisible()
  await expect(swap).toBeFocused()

  await ownerPage.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(findRow(ownerPage, MADISOFT)).toBeFocused()
})

test('a step edit stays off Percorso until it is published, then shows there', async ({
  ownerPage,
}) => {
  const note = `Una nota ${createUniqueWord()}.`
  await openProfile(ownerPage)
  const step = await openStep(ownerPage, A_CUBE)
  await step.getByLabel('Una riga sotto il ruolo').fill(note)
  await expectSaved(ownerPage)

  expect(await readPercorsoHtml(ownerPage)).not.toContain(note)

  await publish(step, 'Pubblica la tappa')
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
  await openHeader(ownerPage)
  await ownerPage.getByLabel('Titolo di Percorso').fill(title)
  await expectSaved(ownerPage)
  await publish(ownerPage, 'Pubblica il profilo')

  await ownerPage.goto('/percorso')
  await expect(
    ownerPage.getByRole('heading', { level: 1, name: title }),
  ).toBeVisible()

  // Put Percorso back as it was.
  await openProfile(ownerPage)
  await openHeader(ownerPage)
  await ownerPage.getByLabel('Titolo di Percorso').fill(PERCORSO_TITLE)
  await expectSaved(ownerPage)
  await publish(ownerPage, 'Pubblica il profilo')
})

/** The texts the site always shows, by the Profile row whose panel holds them. */
const SHOWN_TEXTS = [
  [
    /Hero della home/,
    ['Etichetta di stato', 'Titolo · riga 1', 'Titolo · riga 2', 'Sottotitolo'],
  ],
  [/Contatti e link/, ['Nome', 'Testo del pulsante di contatto']],
  [/Competenze e lingue/, ['Frontend', 'Backend', 'Infra']],
  [/Intestazione/, ['Titolo di Percorso']],
] as const

/**
 * Home and Percorso as the server renders them, footer included, in every
 * locale. Scripts left out: they carry the time each query was read.
 */
test('a step is deleted from its panel and comes back from the Cestino', async ({
  ownerPage,
}) => {
  const word = createUniqueWord()
  const title = `Tappa da eliminare ${word}`
  await openProfile(ownerPage)
  await ownerPage.getByRole('button', { name: 'Aggiungi tappa' }).click()
  await ownerPage.getByLabel('Ruolo e azienda').fill(title)
  await expectSaved(ownerPage)

  const remove = ownerPage.getByRole('button', {
    name: `Elimina la tappa ${title}`,
  })
  await remove.click()
  const dialog = ownerPage.getByRole('dialog', {
    name: `Eliminare la tappa ${title}?`,
  })
  // Never published: nothing leaves the site.
  await expect(dialog.getByText(/È pubblicata/)).toBeHidden()
  await dialog.getByRole('button', { name: 'Annulla' }).click()
  await expect(remove).toBeFocused()
  await remove.click()
  await dialog.getByRole('button', { name: 'Elimina la tappa' }).click()
  await expect(findRow(ownerPage, title)).toBeHidden()

  await ownerPage.goto('/cms/cestino')
  await ownerPage.getByRole('button', { name: `Ripristina ${title}` }).click()
  await expect(ownerPage.getByText('Ripristinato in bozza.')).toBeVisible()
  await openProfile(ownerPage)
  await expect(findRow(ownerPage, title)).toBeVisible()

  // Leaves no draft behind for the specs that publish everything.
  await openStep(ownerPage, title)
  await remove.click()
  await dialog.getByRole('button', { name: 'Elimina la tappa' }).click()
  await expect(findRow(ownerPage, title)).toBeHidden()
})

async function readSitePages(request: APIRequestContext) {
  const pages: string[] = []
  for (const prefix of ['', '/en', '/fr', '/de']) {
    for (const path of ['/', '/percorso']) {
      const response = await request.get(`${prefix}${path}`)
      expect(response.ok()).toBe(true)
      // Scripts and the CSP nonce change with every request.
      pages.push(
        (await response.text())
          .replace(/<script[\s\S]*?<\/script>/g, '')
          .replace(/ nonce="[^"]*"/g, '')
          .replace(/<meta property="csp-nonce"[^>]*>/, ''),
      )
    }
  }
  return pages
}

test('an emptied Profile is blocked, and the site stays as it was in every locale', async ({
  ownerPage,
}) => {
  const before = await readSitePages(ownerPage.request)
  await openProfile(ownerPage)
  const originals: { row: RegExp; label: string; value: string }[] = []
  try {
    for (const [row, labels] of SHOWN_TEXTS) {
      await ownerPage.getByRole('button', { name: row }).click()
      for (const label of labels) {
        const field = ownerPage.getByLabel(label, { exact: true })
        originals.push({ row, label, value: await field.inputValue() })
        await field.fill('')
      }
    }
    await expectSaved(ownerPage)
    await ownerPage
      .getByRole('button', { name: 'Pubblica il profilo', exact: true })
      .click()

    await expect(
      ownerPage.getByText('Pubblicazione bloccata dai controlli'),
    ).toBeVisible()
    expect(await readSitePages(ownerPage.request)).toEqual(before)
  } finally {
    // Put the draft back as it was, whatever the outcome.
    for (const { row, label, value } of originals) {
      await ownerPage.getByRole('button', { name: row }).click()
      await ownerPage.getByLabel(label, { exact: true }).fill(value)
    }
    await expectSaved(ownerPage)
  }
})

test('a figure typed into a bullet instead of a metric is refused at publish', async ({
  ownerPage,
}) => {
  await openProfile(ownerPage)
  const step = await openStep(ownerPage, A_CUBE)
  const bullets = step.getByLabel('Cosa ho fatto, uno per riga')
  const original = await bullets.inputValue()
  try {
    await bullets.fill(`${original}\nHo scritto 500 righe a mano`)
    await expectSaved(ownerPage)
    await step.getByRole('button', { name: 'Pubblica la tappa' }).click()
    await expect(
      step.getByText('Pubblicazione bloccata dai controlli'),
    ).toBeVisible()
  } finally {
    // Put the draft back as it was, whatever the outcome.
    await bullets.fill(original)
    await expectSaved(ownerPage)
  }
})
