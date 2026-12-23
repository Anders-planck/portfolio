import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { waitForEntrances } from './stillness.fixture'
import { createUniqueWord } from './unique-word.fixture'

// Publishes a note and takes the site back, so what the site shows is as it
// was when the test ends. It runs alone (playwright.config.ts): a rollback
// restores the whole site, so no other spec may publish while it runs.
test.describe.configure({ mode: 'serial' })

async function expectNoAxeViolations(page: Page) {
  // A panel fades in: axe would read its text half faded.
  await waitForEntrances(page)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
}

async function writeNote(page: Page, title: string, slug: string) {
  await page.goto('/cms/note')
  await page.getByRole('button', { name: 'Nuova nota' }).click()
  await page.getByLabel('Titolo', { exact: true }).fill(title)
  await page
    .getByLabel('Testo in Markdown')
    .fill('Una prova della pubblicazione.')
  await page.getByLabel('Slug', { exact: true }).fill(slug)
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
}

test('the owner edits, previews, publishes, reads the history and takes the site back', async ({
  ownerPage,
  context,
}) => {
  const word = createUniqueWord()
  const title = `Pubblica ${word}`
  const chapterTitle = `Da Ferrara ${word}.`
  await writeNote(ownerPage, title, `pubblica-${word}`)

  // Anteprima: a chapter edit shows as a draft, with the public site unchanged.
  await ownerPage.goto('/cms/pagine')
  await ownerPage
    .getByRole('list', { name: 'Capitoli della home' })
    .getByRole('button', { name: 'Percorso' })
    .click()
  await ownerPage
    .getByRole('complementary', { name: 'Percorso' })
    .getByLabel('Titolo', { exact: true })
    .fill(chapterTitle)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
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
  await preview.close()

  // Pubblica: only this note is chosen, with what changes and the checks.
  await ownerPage.goto('/cms/pubblica')
  await expect(
    ownerPage.getByRole('heading', { level: 1, name: 'Pubblica' }),
  ).toBeVisible()
  await ownerPage.getByRole('button', { name: 'Deseleziona tutto' }).click()
  const changes = ownerPage.getByRole('list', { name: /modific/ })
  await changes.getByRole('checkbox', { name: `Includi ${title}` }).check()
  await changes
    .getByRole('listitem')
    .filter({ hasText: /Pagina · / })
    .getByRole('checkbox')
    .check()
  // The panel says what the note would change.
  await changes.getByText(title, { exact: true }).last().click()
  const panel = ownerPage.getByRole('complementary')
  await expect(panel.getByText('Cosa cambia')).toBeVisible()
  await expect(panel.getByText(title).first()).toBeVisible()
  await expectNoAxeViolations(ownerPage)
  await panel.getByRole('button', { name: 'Chiudi' }).click()

  await ownerPage.getByLabel('Nota della pubblicazione').fill(`Prova ${word}`)
  await ownerPage.getByRole('button', { name: 'Pubblica ora' }).click()
  await expect(
    ownerPage.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
  await expect(
    ownerPage
      .getByRole('list', { name: 'Pubblicazioni' })
      .getByText(`Prova ${word}`, { exact: true }),
  ).toBeVisible()
  await ownerPage.goto('/note')
  await expect(
    ownerPage.getByRole('link', { name: new RegExp(title) }),
  ).toBeVisible()

  // Cronologia: the version is there, with what it changed.
  await ownerPage.goto('/cms/cronologia')
  await ownerPage.getByText(title, { exact: true }).click()
  await ownerPage.getByText(`Prova ${word} · `).click()
  await expect(
    ownerPage.getByText('Cosa cambiava rispetto alla versione prima'),
  ).toBeVisible()
  await expectNoAxeViolations(ownerPage)

  // Rollback: the dialog says the note goes offline, and the site follows.
  await ownerPage.goto('/cms/pubblica')
  const back = ownerPage.getByRole('button', { name: /^Torna qui/ }).first()
  // "Torna qui: pubblicazione del <when>": the date it goes back to.
  const when = (await back.getAttribute('aria-label'))?.split(' del ')[1]
  await back.click()
  await expect(
    ownerPage.getByRole('heading', { name: 'Tornare a questa pubblicazione?' }),
  ).toBeVisible()
  const dialog = ownerPage.getByRole('dialog')
  await expect(dialog.getByText(`Nota · ${title}`)).toBeVisible()
  await expect(dialog.getByText('va offline')).toBeVisible()
  await ownerPage.getByRole('button', { name: 'Torna indietro' }).click()
  await expect(ownerPage.getByText('Il sito è tornato indietro.')).toBeVisible()
  await ownerPage.goto('/note')
  await expect(
    ownerPage.getByRole('link', { name: new RegExp(title) }),
  ).toHaveCount(0)

  // Attività: the publish and the rollback are on record.
  await ownerPage.goto('/cms/attivita')
  await expect(
    ownerPage.getByText('Sito riportato indietro').first(),
  ).toBeVisible()
  await expect(
    ownerPage.getByText(`Com’era dopo il ${String(when)}`).first(),
  ).toBeVisible()
  await expect(ownerPage.getByText(`Prova ${word}`).first()).toBeVisible()
  await expectNoAxeViolations(ownerPage)
})

test('a deleted project draft waits in Cestino and comes back as a draft', async ({
  ownerPage,
}) => {
  const title = `Cestino ${createUniqueWord()}`
  await ownerPage.goto('/cms/progetti')
  await ownerPage.getByRole('button', { name: 'Nuovo progetto' }).click()
  await ownerPage.getByLabel('Titolo', { exact: true }).fill(title)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()

  await ownerPage.goto('/cms/progetti')
  await ownerPage.getByRole('button', { name: `Elimina ${title}` }).click()
  await ownerPage.getByRole('button', { name: 'Elimina il progetto' }).click()
  await expect(
    ownerPage.getByRole('link', { name: title, exact: true }),
  ).toHaveCount(0)

  await ownerPage.goto('/cms/cestino')
  await expect(ownerPage.getByText(title)).toBeVisible()
  await expectNoAxeViolations(ownerPage)
  await ownerPage.getByRole('button', { name: `Ripristina ${title}` }).click()
  await expect(ownerPage.getByText('Ripristinato in bozza.')).toBeVisible()

  // Leave the drafts as they were: delete the restored project again.
  await ownerPage.goto('/cms/progetti')
  await expect(
    ownerPage.getByRole('link', { name: title, exact: true }),
  ).toBeVisible()
  await ownerPage.getByRole('button', { name: `Elimina ${title}` }).click()
  await ownerPage.getByRole('button', { name: 'Elimina il progetto' }).click()
})

test('Panoramica, Attività and Accessi show the state of the site and the access, with no axe violations', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms')
  // Sized as level 3 by the board; Playwright reads the tag, not aria-level.
  for (const name of ['Ultima pubblicazione', 'Assistente AI']) {
    await expect(ownerPage.getByRole('heading', { name })).toHaveAttribute(
      'aria-level',
      '2',
    )
  }
  await expectNoAxeViolations(ownerPage)

  await ownerPage.goto('/cms/sessioni')
  await expect(
    ownerPage.getByRole('heading', { level: 1, name: 'Accessi' }),
  ).toBeVisible()
  await expect(ownerPage.getByText('Questo browser')).toBeVisible()
  await expectNoAxeViolations(ownerPage)
})
