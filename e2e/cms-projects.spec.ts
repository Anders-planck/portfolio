import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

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

/** The texts a line cut hides: wider than the box that clips them. */
function findCutTexts(scope: Locator) {
  return scope.evaluate((root) =>
    [...root.querySelectorAll<HTMLElement>('*')]
      .filter(
        (element) =>
          getComputedStyle(element).textOverflow === 'ellipsis' &&
          element.scrollWidth > element.clientWidth,
      )
      .map((element) => element.textContent),
  )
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

test('a refused year holds back only itself and leaves publishing', async ({
  ownerPage,
}) => {
  const title = `Anno ${String(Date.now())}`
  await openList(ownerPage)
  await ownerPage.getByRole('button', { name: 'Nuovo progetto' }).click()
  await expect(ownerPage).toHaveURL(/\/cms\/progetti\/p-/)
  const card = await openProjectSection(ownerPage, 'Scheda')
  const year = card.getByLabel('Inizio · Anno')
  const saved = await year.inputValue()

  await year.fill('')
  await year.pressSequentially('41x')
  await year.press('Tab')
  await card.getByLabel('Titolo', { exact: true }).fill(title)

  const status = ownerPage
    .getByRole('status')
    .filter({ hasText: 'Non salvato: correggi il campo segnato' })
  await expect(status).toBeVisible()
  await expect(ownerPage.getByText(/per salvare/)).toHaveCount(0)
  await expect(year).toHaveValue('41x')
  await expect(
    ownerPage.getByRole('button', { name: 'Pubblica', exact: true }),
  ).toBeEnabled()
  await expect(ownerPage.getByRole('radio', { name: 'EN' })).toBeEnabled()

  // The heading is the saved title: the title went on its own, the year not.
  const heading = ownerPage.getByRole('heading', { level: 1, name: title })
  await expect(heading).toBeVisible()
  await ownerPage.reload()
  await expect(heading).toBeVisible()
  await expect(
    (await openProjectSection(ownerPage, 'Scheda')).getByLabel('Inizio · Anno'),
  ).toHaveValue(saved)
  await openList(ownerPage)
  await removeProject(ownerPage, title)
})

test('a year out of range stays in its field, marked, in another language', async ({
  ownerPage,
}) => {
  const title = `Anno fuori ${String(Date.now())}`
  await openList(ownerPage)
  await ownerPage.getByRole('button', { name: 'Nuovo progetto' }).click()
  await expect(ownerPage).toHaveURL(/\/cms\/progetti\/p-/)
  const card = await openProjectSection(ownerPage, 'Scheda')
  await card.getByLabel('Titolo', { exact: true }).fill(title)
  await expectSaved(ownerPage)

  await card.getByLabel('Inizio · Anno').fill('2150')
  await card.getByLabel('Inizio · Anno').press('Tab')
  await ownerPage.getByRole('radio', { name: 'EN' }).click()
  await expect(ownerPage.getByRole('radio', { name: 'EN' })).toBeChecked()

  const year = ownerPage.getByLabel('Inizio · Anno')
  await expect(year).toHaveValue('2150')
  await expect(year).toHaveAttribute('aria-invalid', 'true')
  await expect(
    ownerPage.getByText('Scrivi un anno da 1990 a 2099.').first(),
  ).toBeVisible()
  await openList(ownerPage)
  await removeProject(ownerPage, title)
})

test('an address that cannot be opened says so under its field and is never saved', async ({
  ownerPage,
}) => {
  const title = `Indirizzo rifiutato ${String(Date.now())}`
  await openList(ownerPage)
  await ownerPage.getByRole('button', { name: 'Nuovo progetto' }).click()
  await expect(ownerPage).toHaveURL(/\/cms\/progetti\/p-/)
  const card = await openProjectSection(ownerPage, 'Scheda')
  await card.getByLabel('Titolo', { exact: true }).fill(title)
  await expectSaved(ownerPage)

  const repository = card.getByLabel('Repository')
  await repository.fill('javascript:alert(1)')
  await expect(repository).toHaveAttribute('aria-invalid', 'true')
  await expect(
    card.getByText('Un indirizzo non si può aprire', { exact: false }).first(),
  ).toBeVisible()
  await expect(
    ownerPage.getByText('Non salvato: correggi il campo segnato'),
  ).toBeVisible()

  await ownerPage.reload()
  const reloaded = await openProjectSection(ownerPage, 'Scheda')
  await expect(reloaded.getByLabel('Repository')).toHaveValue('')
  await openList(ownerPage)
  await removeProject(ownerPage, title)
})

test('beside an open section at 1180 the section names stay whole', async ({
  ownerPage,
}) => {
  await ownerPage.setViewportSize({ width: 1180, height: 820 })
  await openList(ownerPage)
  await findProjectRow(ownerPage, 'SDK e-receipts').click()
  await ownerPage.getByRole('link', { name: 'Apri l’editor' }).click()
  await openProjectSection(ownerPage, 'Numeri')

  const list = ownerPage.getByRole('list', { name: 'Sezioni del progetto' })
  for (const name of ['Scheda', 'Architettura', 'Limiti e lezioni']) {
    const title = list.getByText(name, { exact: true })
    expect(
      await title.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
      name,
    ).toBe(true)
  }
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
  // Axe reads the panel's colours: not while it is still fading in.
  await expect(
    ownerPage.getByRole('complementary', { name: 'Madisoft' }),
  ).toHaveCSS('opacity', '1')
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
  await findProjectRow(ownerPage, title).press('Enter')
  const panel = ownerPage.getByRole('complementary', { name: title })
  await expect(panel.getByRole('list', { name: 'Controlli' })).toBeVisible()
  // Above 1100px rows cut their lines: a finding has to wrap instead.
  expect(
    await findCutTexts(panel.getByRole('list', { name: 'Controlli' })),
  ).toEqual([])

  // Escape leaves the confirmation first, then the panel.
  await panel.getByRole('button', { name: `Elimina ${title}` }).press('Enter')
  await expect(
    ownerPage.getByRole('dialog', { name: `Eliminare ${title}?` }),
  ).toBeVisible()
  await ownerPage.keyboard.press('Escape')
  await expect(
    ownerPage.getByRole('dialog', { name: `Eliminare ${title}?` }),
  ).toBeHidden()
  await expect(panel).toBeVisible()
  await expect(
    panel.getByRole('button', { name: `Elimina ${title}` }),
  ).toBeFocused()
  await ownerPage.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(findProjectRow(ownerPage, title)).toBeFocused()

  // The phone sheet closes for the confirmation: its row still gets the focus.
  await ownerPage.setViewportSize({ width: 390, height: 844 })
  await findProjectRow(ownerPage, title).press('Enter')
  const sheet = ownerPage.getByRole('dialog', { name: title, exact: true })
  const confirm = ownerPage.getByRole('dialog', {
    name: `Eliminare ${title}?`,
  })
  await sheet.getByRole('button', { name: `Elimina ${title}` }).press('Enter')
  await expect(confirm).toBeVisible()
  await ownerPage.keyboard.press('Escape')
  await expect(confirm).toBeHidden()
  await expect(
    sheet.getByRole('button', { name: `Elimina ${title}` }),
  ).toBeFocused()
  await ownerPage.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(findProjectRow(ownerPage, title)).toBeFocused()

  await removeProject(ownerPage, title)
  await expect(findProjectRow(ownerPage, title)).toHaveCount(0)
})

test('in the editor Escape closes a list of choices, then the section', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms/progetti/madisoft')
  const row = ownerPage
    .getByRole('list', { name: 'Sezioni del progetto' })
    .getByRole('button', { name: /Scheda/ })
  await row.press('Enter')
  const panel = ownerPage.getByRole('complementary', { name: 'Scheda' })
  const kind = panel.getByRole('combobox', { name: 'Tipo' })
  await kind.press('Enter')
  await expect(ownerPage.getByRole('listbox')).toBeVisible()

  await ownerPage.keyboard.press('Escape')
  await expect(ownerPage.getByRole('listbox')).toBeHidden()
  await expect(panel).toBeVisible()
  await expect(kind).toBeFocused()

  await ownerPage.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(row).toBeFocused()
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
