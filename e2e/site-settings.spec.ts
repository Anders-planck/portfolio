import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'

// Menu, languages, SEO and redirects are global state: these tests run one
// after another, and the last one puts everything back.
test.describe.configure({ mode: 'serial' })

async function openNavigation(page: Page) {
  await page.goto('/cms/navigazione')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Navigazione e SEO' }),
  ).toBeVisible()
  await expect(page.getByLabel('Titolo · Home')).toBeVisible()
}

async function publish(page: Page) {
  await page.getByRole('button', { name: 'Pubblica' }).click()
  await expect(
    page.getByText('Pubblicato: il sito mostra la bozza.'),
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
  await setText(ownerPage, 'Titolo · Home', HOME_TITLE)
  await setText(ownerPage, 'Descrizione · Home', HOME_DESCRIPTION)
  await setSwitch(ownerPage, 'Note visibile nel menu', false)
  await setSwitch(ownerPage, 'Français attiva', false)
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

test('a redirect the owner publishes answers with its status', async ({
  ownerPage,
  request,
}) => {
  await openNavigation(ownerPage)
  await ownerPage
    .getByRole('button', { name: 'Aggiungi un indirizzo', exact: true })
    .click()
  await setText(ownerPage, 'Vecchio indirizzo', '/vecchio/:slug')
  await setText(ownerPage, 'Nuovo indirizzo', '/lavori/:slug')
  await publish(ownerPage)

  const moved = await request.get('/vecchio/bussola', { maxRedirects: 0 })
  expect(moved.status()).toBe(301)
  expect(moved.headers().location).toBe('/lavori/bussola')
})

test('a redirect to another site saves but blocks the publish', async ({
  ownerPage,
}) => {
  await openNavigation(ownerPage)
  await setText(ownerPage, 'Nuovo indirizzo', 'https://other.test/x')
  await ownerPage.getByRole('button', { name: 'Pubblica' }).click()
  await expect(
    ownerPage.getByText('Pubblicazione bloccata dai controlli'),
  ).toBeVisible()
})

test('a project the owner names in a language answers there and moves from its key', async ({
  ownerPage,
  request,
}) => {
  await openNavigation(ownerPage)
  // The test before left a redirect to another site in the draft (it blocks
  // the publish); put the valid address back.
  await setText(ownerPage, 'Nuovo indirizzo', '/lavori/:slug')
  await ownerPage
    .getByRole('button', { name: 'Aggiungi un indirizzo per lingua' })
    .click()
  await setText(ownerPage, 'Chiave · riga 1', 'sdk')
  await setText(ownerPage, 'Indirizzo · riga 1', 'the-sdk')
  await publish(ownerPage)

  expect((await request.get('/en/lavori/the-sdk')).status()).toBe(200)
  const moved = await request.get('/en/lavori/sdk', { maxRedirects: 0 })
  expect(moved.status()).toBe(301)
  expect(moved.headers().location).toBe('/en/lavori/the-sdk')
  // The other languages keep the key, and the page links the English name.
  expect((await request.get('/lavori/sdk')).status()).toBe(200)
  const italian = await (await request.get('/lavori/sdk')).text()
  expect(italian).toContain('/en/lavori/the-sdk')
})

test('everything goes back as it was', async ({ ownerPage, request }) => {
  await openNavigation(ownerPage)
  await setText(ownerPage, 'Titolo · Home', '')
  await setText(ownerPage, 'Descrizione · Home', '')
  await setSwitch(ownerPage, 'Note visibile nel menu', true)
  await setSwitch(ownerPage, 'Français attiva', true)
  await ownerPage
    .getByRole('button', { name: /^Togli il reindirizzamento/ })
    .click()
  await ownerPage.getByRole('button', { name: 'Togli la riga 1' }).click()
  await publish(ownerPage)

  expect((await request.get('/fr')).status()).toBe(200)
  const moved = await request.get('/vecchio/bussola', { maxRedirects: 0 })
  expect(moved.status()).toBe(404)
  expect((await request.get('/en/lavori/the-sdk')).status()).toBe(404)
})
