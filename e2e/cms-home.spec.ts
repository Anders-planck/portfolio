import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'

// Publishing changes what Home shows, so these tests run one after another.
// They change only the Percorso title and the AI face, which no other spec
// reads, and put them back.
test.describe.configure({ mode: 'serial' })

const PERCORSO_TITLE = 'Da Ferrara, un passo alla volta.'
const AI_FACE_LABEL = 'AI controllata'

/** A word no earlier run left on Home: letters only (ADR 0004). */
function createUniqueWord() {
  return Date.now()
    .toString()
    .replace(/\d/g, (numeral) => 'abcdefghij'.charAt(Number(numeral)))
}

async function expectSaved(page: Page) {
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
}

async function openPagesEditor(page: Page) {
  await page.goto('/cms/pagine')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Pagine e capitoli' }),
  ).toBeVisible()
}

/** The section of one chapter in the editor, named by its heading. */
function findChapterSection(page: Page, heading: string) {
  return page.getByRole('region', { name: heading })
}

async function publish(page: Page) {
  await page.getByRole('button', { name: 'Pubblica' }).click()
  await expect(
    page.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
}

async function publishPercorsoTitle(page: Page, title: string) {
  await openPagesEditor(page)
  await findChapterSection(page, '04 · Percorso')
    .getByLabel('Titolo')
    .fill(title)
  await expectSaved(page)
  await publish(page)
}

test('Pagine e capitoli lists Home’s chapters, in the Sito group, with no axe violations', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms')
  await ownerPage.getByRole('link', { name: 'Pagine e capitoli' }).click()

  await expect(
    ownerPage.getByRole('heading', { level: 3, name: /^0\d · / }),
  ).toHaveCount(6)
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

test('a chapter edit shows in preview, stays off Home, and publishing puts it there', async ({
  ownerPage,
  context,
}) => {
  const title = `Da Ferrara ${createUniqueWord()}.`
  await openPagesEditor(ownerPage)
  await findChapterSection(ownerPage, '04 · Percorso')
    .getByLabel('Titolo')
    .fill(title)
  await expectSaved(ownerPage)

  await ownerPage.getByRole('button', { name: 'Anteprima' }).click()
  const [preview] = await Promise.all([
    context.waitForEvent('page'),
    ownerPage.getByRole('link', { name: /Apri l’anteprima/ }).click(),
  ])
  await expect(
    preview.getByText(
      'Stai guardando una bozza: il sito pubblico non è cambiato.',
    ),
  ).toBeVisible()
  await expect(
    preview.getByRole('heading', { level: 2, name: title }),
  ).toBeVisible()
  expect(
    await preview.locator('meta[name="robots"]').getAttribute('content'),
  ).toContain('noindex')

  const home = await context.newPage()
  await home.goto('/')
  await expect(
    home.getByRole('heading', { level: 2, name: title }),
  ).toHaveCount(0)

  await publish(ownerPage)
  await home.goto('/')
  await expect(
    home.getByRole('heading', { level: 2, name: title }),
  ).toBeVisible()

  // Put Home back as it was.
  await publishPercorsoTitle(ownerPage, PERCORSO_TITLE)
})

test('a chapter moves down and back up with the keyboard', async ({
  ownerPage,
}) => {
  await openPagesEditor(ownerPage)
  const moveDown = ownerPage.getByRole('button', {
    name: 'Sposta giù 03 · Come uso l’AI',
  })
  await moveDown.focus()
  await ownerPage.keyboard.press('Enter')
  await expect(
    ownerPage.getByRole('heading', { level: 3, name: '04 · Come uso l’AI' }),
  ).toBeVisible()
  await expectSaved(ownerPage)

  await ownerPage
    .getByRole('button', { name: 'Sposta su 04 · Come uso l’AI' })
    .focus()
  await ownerPage.keyboard.press('Enter')
  await expect(
    ownerPage.getByRole('heading', { level: 3, name: '03 · Come uso l’AI' }),
  ).toBeVisible()
  await expectSaved(ownerPage)
})

async function publishAiFaceLabel(page: Page, label: string) {
  await page.goto('/cms/scena')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Scena 3D' }),
  ).toBeVisible()
  await page
    .getByRole('region', { name: 'Faccia 04' })
    .getByLabel('Etichetta (disciplina)')
    .fill(label)
  await expectSaved(page)
  await publish(page)
}

test('Scena 3D edits a face, and publishing puts it on Home', async ({
  ownerPage,
}) => {
  const label = `AI ${createUniqueWord()}`
  await publishAiFaceLabel(ownerPage, label)
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])

  await ownerPage.goto('/')
  await expect(ownerPage.locator('#discipline').getByText(label)).toBeVisible()

  // Put Home back as it was.
  await publishAiFaceLabel(ownerPage, AI_FACE_LABEL)
})
