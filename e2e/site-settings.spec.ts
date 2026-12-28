import { expect, type Page } from '@playwright/test'

import { openNotePublication, openNoteSettings } from './cms-editor'
import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

// Menu, languages, SEO, indexing and redirects are global state: these tests run one
// after another, and the last one puts everything back.
test.describe.configure({ mode: 'serial' })

async function openNavigation(page: Page) {
  await page.goto('/cms/navigazione')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Navigazione e SEO' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: /^Home / })).toBeVisible()
}

/** Closes the panel, or the dialog of a redirect. */
async function close(page: Page) {
  await page.getByRole('button', { name: 'Chiudi', exact: true }).click()
}

/** A row by the start of its name, after its mark if it has one. */
async function openRow(page: Page, title: string) {
  await page.getByRole('button', { name: new RegExp(`^.?.?${title} `) }).click()
}

async function writeHomeSeo(page: Page, title: string, description: string) {
  await openRow(page, 'Home')
  await setText(page, 'Titolo', title)
  await setText(page, 'Descrizione', description)
  await close(page)
}

async function setLocale(page: Page, name: string, isOn: boolean) {
  await openRow(page, 'Lingue')
  await setSwitch(page, name, isOn)
  await close(page)
}

async function publish(page: Page) {
  await page.getByRole('button', { name: 'Pubblica' }).click()
  await expect(
    page.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
}

async function expectSaved(page: Page) {
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
}

async function setText(page: Page, label: string, value: string) {
  const field = page.getByLabel(label, { exact: true })
  await field.fill(value)
  await field.press('Tab')
}

async function setSwitch(page: Page, name: string, isOn: boolean) {
  const control = page.getByRole('switch', { name })
  if ((await control.isChecked()) !== isOn) {
    await control.click()
  }
  await expect(control).toBeChecked({ checked: isOn })
}

const HOME_TITLE = 'Anders Planck · Software Engineer su misura'
const HOME_DESCRIPTION = 'Sviluppo software con attenzione ai dettagli.'

test('the SEO, the menu and the languages the owner publishes reach the site', async ({
  ownerPage,
  request,
}) => {
  await openNavigation(ownerPage)
  await writeHomeSeo(ownerPage, HOME_TITLE, HOME_DESCRIPTION)
  await setSwitch(ownerPage, 'Note visibile nel menu', false)
  await setLocale(ownerPage, 'Français', false)
  await publish(ownerPage)

  const home = await (await request.get('/')).text()
  expect(home).toContain(`<title>${HOME_TITLE}</title>`)
  expect(home).toContain(`content="${HOME_DESCRIPTION}"`)
  expect(home).toContain(`property="og:title" content="${HOME_TITLE}"`)
  // The header no longer links Note, and no page links French.
  expect(home).toContain('hrefLang="en"')
  expect(home).not.toContain('hrefLang="fr"')
  // A language switched off is a page that does not exist.
  expect((await request.get('/fr')).status()).toBe(404)
  expect((await request.get('/fr/note/rss.xml')).status()).toBe(404)
  expect((await request.get('/en')).status()).toBe(200)

  await ownerPage.goto('/')
  const header = ownerPage.getByRole('navigation').first()
  await expect(header.getByRole('link', { name: 'Lavori' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Note' })).toHaveCount(0)
})

test('the sitemap and robots stay closed off the production host', async ({
  request,
}) => {
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  expect(await robots.text()).toBe('User-agent: *\nDisallow: /\n')
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.headers()['content-type']).toContain('application/xml')
  expect(await sitemap.text()).not.toContain('<url>')
})

test('the sitemap and the Person data the owner switches off are gone', async ({
  ownerPage,
  request,
}) => {
  const readHome = async () => (await request.get('/')).text()
  expect(await readHome()).toContain('"@type":"Person"')
  await openNavigation(ownerPage)
  await openRow(ownerPage, 'Indicizzazione')
  await setSwitch(ownerPage, 'Sitemap automatica', false)
  await setSwitch(ownerPage, 'Dati strutturati «Person» nella home', false)
  await close(ownerPage)
  await publish(ownerPage)

  expect((await request.get('/sitemap.xml')).status()).toBe(404)
  expect(await (await request.get('/robots.txt')).text()).not.toContain(
    'Sitemap',
  )
  expect(await readHome()).not.toContain('application/ld+json')

  await openRow(ownerPage, 'Indicizzazione')
  await setSwitch(ownerPage, 'Sitemap automatica', true)
  await setSwitch(ownerPage, 'Dati strutturati «Person» nella home', true)
  await close(ownerPage)
  // The first publish's words are still on the page: wait for the site.
  await ownerPage.getByRole('button', { name: 'Pubblica' }).click()
  await expect
    .poll(async () => (await request.get('/sitemap.xml')).status())
    .toBe(200)
  expect(await readHome()).toContain('"@type":"Person"')
})

test('the old projects anchor lands on Lavori', async ({ page }) => {
  await page.goto('/#projects')
  await expect(page).toHaveURL(/\/lavori$/)
})

test('a redirect the owner publishes answers with its status', async ({
  ownerPage,
  request,
}) => {
  await openNavigation(ownerPage)
  await openRow(ownerPage, 'Indirizzi cambiati')
  await setText(ownerPage, 'Vecchio indirizzo', '/vecchio/:slug')
  await setText(ownerPage, 'Nuovo indirizzo', '/lavori/:slug')
  await ownerPage.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await close(ownerPage)
  await publish(ownerPage)

  const moved = await request.get('/vecchio/bussola', { maxRedirects: 0 })
  expect(moved.status()).toBe(301)
  expect(moved.headers().location).toBe('/lavori/bussola')
})

test('a redirect to another site saves but blocks the publish', async ({
  ownerPage,
}) => {
  await openNavigation(ownerPage)
  await openRow(ownerPage, 'Indirizzi cambiati')
  await ownerPage.getByRole('button', { name: /^\/vecchio\/:slug/ }).click()
  const dialog = ownerPage.getByRole('dialog')
  await dialog.getByLabel('Nuovo indirizzo').fill('https://other.test/x')
  await dialog.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await close(ownerPage)
  await ownerPage.getByRole('button', { name: 'Pubblica' }).click()
  await expect(
    ownerPage.getByText('Pubblicazione bloccata dai controlli'),
  ).toBeVisible()
})

test('a note the owner names in a language answers there and moves from its slug', async ({
  ownerPage,
  request,
}) => {
  // The address lives in the note's own English copy (not in Navigazione).
  // The note stays published: its slug is unique to this run.
  const word = createUniqueWord()
  const italianSlug = `indirizzi-${word}`
  const englishSlug = `addresses-${word}`
  await ownerPage.goto('/cms/note')
  await ownerPage.getByRole('button', { name: 'Nuova nota' }).click()
  await ownerPage
    .getByLabel('Titolo', { exact: true })
    .fill(`Indirizzi ${word}`)
  await ownerPage.getByLabel('Sintesi').fill('Una prova dal browser.')
  await ownerPage.getByLabel('Testo in Markdown').fill('Una prova.')
  await openNoteSettings(ownerPage)
  await ownerPage.getByLabel('Slug', { exact: true }).fill(italianSlug)
  await expectSaved(ownerPage)

  await ownerPage.getByRole('radio', { name: 'EN', exact: true }).click()
  await ownerPage
    .getByLabel('Titolo', { exact: true })
    .fill(`Addresses ${word}`)
  await ownerPage.getByLabel('Testo in Markdown').fill('A test.')
  await ownerPage
    .getByLabel('Indirizzo in questa lingua', { exact: true })
    .fill(englishSlug)
  await expectSaved(ownerPage)
  await openNotePublication(ownerPage)
  await ownerPage.getByRole('button', { name: 'Pubblica ora' }).click()
  await expect(
    ownerPage.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()

  expect((await request.get(`/en/note/${englishSlug}`)).status()).toBe(200)
  const moved = await request.get(`/en/note/${italianSlug}`, {
    maxRedirects: 0,
  })
  expect(moved.status()).toBe(301)
  expect(moved.headers().location).toBe(`/en/note/${englishSlug}`)
  // Italian keeps the slug, and its page links the English name.
  const italian = await request.get(`/note/${italianSlug}`)
  expect(italian.status()).toBe(200)
  expect(await italian.text()).toContain(`/en/note/${englishSlug}`)
})

test('everything goes back as it was', async ({ ownerPage, request }) => {
  await openNavigation(ownerPage)
  await writeHomeSeo(ownerPage, '', '')
  await setSwitch(ownerPage, 'Note visibile nel menu', true)
  await setLocale(ownerPage, 'Français', true)
  await openRow(ownerPage, 'Indirizzi cambiati')
  await ownerPage.getByRole('button', { name: /^\/vecchio\/:slug/ }).click()
  await ownerPage
    .getByRole('button', { name: /^Togli il reindirizzamento/ })
    .click()
  await close(ownerPage)
  await publish(ownerPage)

  expect((await request.get('/fr')).status()).toBe(200)
  const moved = await request.get('/vecchio/bussola', { maxRedirects: 0 })
  expect(moved.status()).toBe(404)
})
