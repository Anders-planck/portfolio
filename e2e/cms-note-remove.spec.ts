import { expect, type Page } from '@playwright/test'

import { openNotePublication, openNoteSettings } from './cms-editor'
import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

const LOCALE_PREFIXES = ['', '/en', '/fr', '/de']

async function writeAndPublishNote(page: Page, title: string, slug: string) {
  await page.goto('/cms/note')
  await page.getByRole('button', { name: 'Nuova nota' }).click()
  await page.getByLabel('Titolo', { exact: true }).fill(title)
  await page.getByLabel('Sintesi').fill('Una prova dal browser.')
  await page.getByLabel('Testo in Markdown').fill('Testo della prova.')
  await openNoteSettings(page)
  await page.getByLabel('Slug', { exact: true }).fill(slug)
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  await openNotePublication(page)
  await page.getByRole('button', { name: 'Pubblica ora' }).click()
  await expect(
    page.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
}

async function readStatuses(page: Page, slug: string) {
  return Promise.all(
    LOCALE_PREFIXES.map(async (prefix) => {
      const response = await page.request.get(`${prefix}/note/${slug}`)
      return response.status()
    }),
  )
}

test('a deleted note leaves the site with the next publish, and comes back from the Cestino', async ({
  ownerPage,
}) => {
  const word = createUniqueWord()
  const title = `Nota da eliminare ${word}`
  const slug = `elimina-${word}`
  await writeAndPublishNote(ownerPage, title, slug)
  expect(await readStatuses(ownerPage, slug)).toEqual([200, 200, 200, 200])

  await ownerPage.goto('/cms/note')
  await ownerPage.getByRole('button', { name: new RegExp(title) }).click()
  const remove = ownerPage.getByRole('button', { name: `Elimina ${title}` })
  // Annulla gives the focus back to Elimina.
  await remove.click()
  await ownerPage.getByRole('button', { name: 'Annulla' }).click()
  await expect(remove).toBeFocused()
  await remove.click()
  const dialog = ownerPage.getByRole('dialog', { name: `Eliminare ${title}?` })
  await expect(
    dialog.getByText(
      'È pubblicata: esce dal sito con la prossima pubblicazione.',
    ),
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Elimina la nota' }).click()
  await expect(dialog).toBeHidden()
  // The focus goes to a neighbouring row.
  expect(
    await ownerPage.evaluate(
      () => document.activeElement?.closest('[aria-label="Note"] li') !== null,
    ),
  ).toBe(true)
  await expect(
    ownerPage.getByRole('button', { name: new RegExp(title) }),
  ).toBeHidden()
  // Still online until a publish takes it off.
  expect(await readStatuses(ownerPage, slug)).toEqual([200, 200, 200, 200])

  await ownerPage.goto('/cms/pubblica')
  await ownerPage.getByRole('button', { name: 'Deseleziona tutto' }).click()
  const changes = ownerPage.getByRole('list', { name: /modific/ })
  const row = changes.getByRole('listitem').filter({ hasText: title })
  await expect(row.getByText('Nota · esce dal sito')).toBeVisible()
  await expect(row.getByText('Eliminato')).toBeVisible()
  await row.getByRole('checkbox', { name: `Includi ${title}` }).check()
  await ownerPage.getByRole('button', { name: 'Pubblica ora' }).click()
  await expect(
    ownerPage.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
  expect(await readStatuses(ownerPage, slug)).toEqual([404, 404, 404, 404])

  await ownerPage.goto('/cms/cestino')
  await ownerPage.getByRole('button', { name: `Ripristina ${title}` }).click()
  await expect(ownerPage.getByText('Ripristinato in bozza.')).toBeVisible()
  await ownerPage.goto('/cms/note')
  await expect(
    ownerPage
      .getByRole('list', { name: 'Note' })
      .getByRole('listitem')
      .filter({ hasText: title }),
  ).toContainText('Bozza')
  expect(await readStatuses(ownerPage, slug)).toEqual([404, 404, 404, 404])
})

test('a scheduled note is unscheduled from its Pubblicazione panel and is a draft again', async ({
  ownerPage,
}) => {
  const word = createUniqueWord()
  const title = `Nota programmata ${word}`
  await ownerPage.goto('/cms/note')
  await ownerPage.getByRole('button', { name: 'Nuova nota' }).click()
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(title)
  await ownerPage.getByLabel('Sintesi').fill('Una prova dal browser.')
  await ownerPage.getByLabel('Testo in Markdown').fill('Testo della prova.')
  await openNoteSettings(ownerPage)
  await ownerPage
    .getByLabel('Slug', { exact: true })
    .fill(`programmata-${word}`)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  const panel = await openNotePublication(ownerPage)
  // A month from now at 10:00, as the field writes it in local time.
  const at = new Date()
  at.setDate(at.getDate() + 30)
  at.setHours(10, 0, 0, 0)
  const day = [
    at.getFullYear(),
    String(at.getMonth() + 1).padStart(2, '0'),
    String(at.getDate()).padStart(2, '0'),
  ].join('-')
  await panel.getByLabel('Giorno e ora').fill(`${day}T10:00`)
  await panel.getByRole('button', { name: 'Programma', exact: true }).click()

  await expect(
    panel.getByText(
      `Andrà online il ${new Intl.DateTimeFormat('it-IT', { dateStyle: 'long' }).format(at)} alle 10:00, con quello che c’è adesso nella bozza.`,
    ),
  ).toBeVisible()
  await expect(
    panel.getByRole('button', { name: 'Pubblica ora' }),
  ).toBeVisible()
  await panel.getByRole('button', { name: 'Annulla la programmazione' }).click()

  await expect(
    panel.getByRole('button', { name: 'Programma', exact: true }),
  ).toBeVisible()
  await ownerPage.goto('/cms/note')
  await expect(
    ownerPage
      .getByRole('list', { name: 'Note' })
      .getByRole('listitem')
      .filter({ hasText: title }),
  ).toContainText('Bozza')
  expect(
    (await ownerPage.request.get(`/note/programmata-${word}`)).status(),
  ).toBe(404)
})
