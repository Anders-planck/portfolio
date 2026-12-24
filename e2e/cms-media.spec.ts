import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

import { openNotePublication, openNoteSettings } from './cms-editor'
import { test } from './cms-test'
import { waitForEntrances } from './stillness.fixture'

// Runs before the other specs (playwright.config.ts): it publishes the CV the
// header's CV button needs. The backend's bucket is the fake R2 server.
test.describe.configure({ mode: 'serial' })

/** A name no earlier run used; letters only (numerals are free numbers). */
function createUniqueWord() {
  return Date.now()
    .toString()
    .replace(/\d/g, (numeral) => 'abcdefghij'.charAt(Number(numeral)))
}

/**
 * A small JPEG with an EXIF block (APP1, `Exif\0\0`) right after its start
 * marker, as a phone photo has: drawn and encoded by the browser itself.
 */
async function createJpegWithExif(page: Page) {
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 40
    canvas.height = 30
    const context = canvas.getContext('2d')
    if (context === null) {
      throw new Error('No 2D canvas')
    }
    context.fillStyle = 'teal'
    context.fillRect(0, 0, 40, 30)
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg')
    })
    if (blob === null) {
      throw new Error('No JPEG')
    }
    const jpeg = new Uint8Array(await blob.arrayBuffer())
    const payload = new TextEncoder().encode('Exif\0\0GPS-secret-place')
    const segmentLength = payload.length + 2
    const app1 = [0xff, 0xe1, segmentLength >> 8, segmentLength & 0xff]
    return [...jpeg.slice(0, 2), ...app1, ...payload, ...jpeg.slice(2)]
  })
  return Buffer.from(bytes)
}

async function uploadFile(
  page: Page,
  file: { name: string; mimeType: string; buffer: Buffer },
) {
  // Through the picker, as the owner does: the header's button opens it.
  const fileChooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Carica un file' }).click()
  await (await fileChooser).setFiles(file)
  await expect(page.getByText(`${file.name} caricato.`)).toBeVisible()
}

function findRow(page: Page, fileName: string) {
  return page
    .getByRole('list', { name: 'Media caricati' })
    .getByRole('listitem')
    .filter({ hasText: fileName })
}

/** Opens a media's row; the panel carries the file's name. */
async function openMedia(page: Page, fileName: string) {
  await findRow(page, fileName).getByRole('button').click()
  return page.getByRole('complementary', { name: fileName })
}

function readFileHref(panel: Locator) {
  return panel.getByRole('link', { name: 'Apri il file' }).getAttribute('href')
}

test('the owner uploads an image without its EXIF and writes its alt', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms/media')
  await expect(
    ownerPage.getByRole('heading', { level: 1, name: 'Media' }),
  ).toBeVisible()
  const fileName = `schermata-${createUniqueWord()}.jpg`

  await uploadFile(ownerPage, {
    name: fileName,
    mimeType: 'image/jpeg',
    buffer: await createJpegWithExif(ownerPage),
  })

  const panel = await openMedia(ownerPage, fileName)
  const href = await readFileHref(panel)
  expect(href).not.toBeNull()
  const stored = await ownerPage.request.get(href ?? '')
  expect(stored.headers()['content-type']).toBe('image/jpeg')
  const storedBytes = await stored.body()
  expect(storedBytes.includes('Exif')).toBe(false)
  expect(storedBytes.includes('GPS-secret-place')).toBe(false)

  const italianAlt = panel.getByRole('textbox', { name: 'Alt · Italiano' })
  await italianAlt.fill('Un rettangolo verde acqua')
  await italianAlt.blur()
  await expect(panel.getByText('Salvato', { exact: true })).toBeVisible()
  // The status fades in; axe must not read its colours half way.
  await ownerPage.emulateMedia({ reducedMotion: 'reduce' })
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
  // What the assistant applies stays under the next letter.
  await panel.getByRole('button', { name: 'Descrivi l’immagine' }).click()
  await panel.getByRole('button', { name: 'Accetta', exact: true }).click()
  await expect(italianAlt).not.toHaveValue('Un rettangolo verde acqua')
  const applied = await italianAlt.inputValue()
  await italianAlt.evaluate((element: HTMLTextAreaElement) => {
    element.focus()
    element.setSelectionRange(element.value.length, element.value.length)
  })
  await ownerPage.keyboard.type('!')
  await expect(italianAlt).toHaveValue(`${applied}!`)
  await italianAlt.blur()
  await expect(panel.getByText('Salvato', { exact: true })).toBeVisible()
  await expect(italianAlt).toHaveValue(`${applied}!`)

  await panel.getByRole('button', { name: 'Chiudi' }).click()
  // One way out, and focus goes back to the row that opened it (UI-04).
  await expect(findRow(ownerPage, fileName).getByRole('button')).toBeFocused()
  await expect(findRow(ownerPage, fileName)).toContainText('Manca: EN, FR, DE')

  // Typed and left by Escape, without leaving the field: saved all the same.
  const reopened = await openMedia(ownerPage, fileName)
  await reopened
    .getByRole('textbox', { name: 'Alt · English' })
    .fill('A teal rectangle')
  await ownerPage.keyboard.press('Escape')
  await expect(findRow(ownerPage, fileName)).toContainText('Manca: FR, DE')
})

test('an alt over 300 characters, typed or pasted, stays whole and unsaved', async ({
  ownerPage,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await ownerPage.goto('/cms/media')
  const fileName = `lungo-${createUniqueWord()}.jpg`
  await uploadFile(ownerPage, {
    name: fileName,
    mimeType: 'image/jpeg',
    buffer: await createJpegWithExif(ownerPage),
  })
  const panel = await openMedia(ownerPage, fileName)
  const italianAlt = panel.getByRole('textbox', { name: 'Alt · Italiano' })
  const tooLong = 'Un rettangolo verde acqua. '.repeat(12)
  const tooLongMessage = (length: number) =>
    ownerPage.getByText(
      `${String(length)} di 300 caratteri: accorcia di ${String(length - 300)}.`,
    )

  // Typed: the last letters go past the limit.
  await italianAlt.fill(tooLong.slice(0, 295))
  await italianAlt.pressSequentially(tooLong.slice(295, 305))
  await italianAlt.blur()
  await expect(tooLongMessage(305)).toBeVisible()
  await expect(italianAlt).toHaveAttribute('aria-invalid', 'true')
  await expect(italianAlt).toHaveValue(tooLong.slice(0, 305))

  // Pasted whole over it.
  await ownerPage.evaluate(
    (text) => navigator.clipboard.writeText(text),
    tooLong,
  )
  await italianAlt.selectText()
  await ownerPage.keyboard.press('ControlOrMeta+V')
  await expect(italianAlt).toHaveValue(tooLong)
  await panel.getByRole('button', { name: 'Chiudi' }).click()

  const reopened = await openMedia(ownerPage, fileName)
  await expect(
    reopened.getByRole('textbox', { name: 'Alt · Italiano' }),
  ).toHaveValue(tooLong)
  await expect(tooLongMessage(tooLong.length)).toBeVisible()
  await ownerPage.reload()
  await expect(findRow(ownerPage, fileName)).toContainText('Manca: IT')
})

test('a CV uploaded in Media and chosen in Profilo is the site’s CV button', async ({
  ownerPage,
}) => {
  const fileName = `cv-${createUniqueWord()}.pdf`
  await ownerPage.goto('/cms/media')
  await uploadFile(ownerPage, {
    name: fileName,
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7\n%%EOF\n'),
  })
  const cvHref = await readFileHref(await openMedia(ownerPage, fileName))

  await ownerPage.goto('/cms/profilo')
  await ownerPage.getByRole('button', { name: /Contatti e link/ }).click()
  await ownerPage.getByRole('combobox', { name: 'CV' }).click()
  await ownerPage.getByRole('option', { name: fileName }).click()
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  await ownerPage.getByRole('button', { name: 'Pubblica', exact: true }).click()
  await expect(
    ownerPage.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()

  await ownerPage.goto('/')
  const cvButton = ownerPage
    .getByRole('banner')
    .getByRole('link', { name: 'CV · PDF' })
  await expect(cvButton).toHaveAttribute('href', cvHref ?? '')
  // The opening chapter's button leads to the same file.
  await expect(
    ownerPage.getByRole('main').getByRole('link', { name: 'CV · PDF' }),
  ).toHaveAttribute('href', cvHref ?? '')
  const cv = await ownerPage.request.get(cvHref ?? '')
  expect(cv.headers()['content-type']).toBe('application/pdf')

  await ownerPage.goto('/cms/media')
  await expect(findRow(ownerPage, fileName)).toContainText('Profilo · CV')
  const panel = await openMedia(ownerPage, fileName)
  await expect(panel.getByText('CV · pubblicato')).toBeVisible()
})

test('a note with a figure shows the image from Media with its alt and caption', async ({
  ownerPage,
}) => {
  const word = createUniqueWord()
  const fileName = `figura-${word}.jpg`
  await ownerPage.goto('/cms/media')
  await uploadFile(ownerPage, {
    name: fileName,
    mimeType: 'image/jpeg',
    buffer: await createJpegWithExif(ownerPage),
  })
  const panel = await openMedia(ownerPage, fileName)
  const italianAlt = panel.getByRole('textbox', { name: 'Alt · Italiano' })
  await italianAlt.fill('Un rettangolo verde acqua')
  await italianAlt.blur()
  await expect(panel.getByText('Salvato', { exact: true })).toBeVisible()
  const imageHref = await readFileHref(panel)
  const directive = await panel.getByText('::figure[didascalia]').textContent()

  await ownerPage.goto('/cms/note')
  await ownerPage.getByRole('button', { name: 'Nuova nota' }).click()
  await ownerPage
    .getByLabel('Titolo', { exact: true })
    .fill(`Nota con figura ${word}`)
  await ownerPage.getByLabel('Sintesi').fill('Una nota con una figura.')
  await ownerPage
    .getByLabel('Testo in Markdown')
    .fill(`Testo.\n\n${(directive ?? '').replace('didascalia', 'Il blocco')}\n`)
  await openNoteSettings(ownerPage)
  await ownerPage.getByLabel('Slug', { exact: true }).fill(`figura-${word}`)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  await openNotePublication(ownerPage)
  await ownerPage.getByRole('button', { name: 'Pubblica ora' }).click()
  await expect(
    ownerPage.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()

  await ownerPage.goto(`/note/figura-${word}`)
  const figure = ownerPage.getByRole('figure')
  await expect(
    figure.getByRole('img', { name: 'Un rettangolo verde acqua' }),
  ).toHaveAttribute('src', imageHref ?? '')
  await expect(figure.getByText('Il blocco')).toBeVisible()
  // The title still rising would read as low contrast.
  await waitForEntrances(ownerPage)
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

test('a file is replaced in place, then deleted to the Cestino and restored', async ({
  ownerPage,
}) => {
  const word = createUniqueWord()
  const buffer = await createJpegWithExif(ownerPage)
  await ownerPage.goto('/cms/media')
  await uploadFile(ownerPage, {
    name: `vecchia-${word}.jpg`,
    mimeType: 'image/jpeg',
    buffer,
  })
  let panel = await openMedia(ownerPage, `vecchia-${word}.jpg`)
  const italian = panel.getByRole('textbox', { name: 'Alt · Italiano' })
  await italian.fill('Un rettangolo verde acqua.')
  await italian.blur()
  await expect(panel.getByText('Salvato', { exact: true })).toBeVisible()
  const code = await panel.getByText(/^::figure/).textContent()

  const fileChooser = ownerPage.waitForEvent('filechooser')
  await panel.getByRole('button', { name: 'Sostituisci il file' }).click()
  await (
    await fileChooser
  ).setFiles({ name: `nuova-${word}.jpg`, mimeType: 'image/jpeg', buffer })
  panel = ownerPage.getByRole('complementary', { name: `nuova-${word}.jpg` })
  await expect(panel).toBeVisible()
  await expect(panel.getByText(/^::figure/)).toHaveText(code ?? '')
  await expect(
    panel.getByRole('textbox', { name: 'Alt · Italiano' }),
  ).toHaveValue('Un rettangolo verde acqua.')

  await panel.getByRole('button', { name: 'Elimina', exact: true }).click()
  const dialog = ownerPage.getByRole('dialog', {
    name: `Eliminare nuova-${word}.jpg?`,
  })
  await dialog.getByRole('button', { name: 'Annulla' }).click()
  await expect(
    ownerPage.getByRole('button', { name: 'Elimina', exact: true }),
  ).toBeFocused()
  await ownerPage.getByRole('button', { name: 'Elimina', exact: true }).click()
  await dialog.getByRole('button', { name: 'Elimina il file' }).click()
  await expect(findRow(ownerPage, `nuova-${word}.jpg`)).toHaveCount(0)

  await ownerPage.goto('/cms/cestino')
  const row = ownerPage
    .getByRole('listitem')
    .filter({ hasText: `nuova-${word}.jpg` })
  await expect(row).toContainText('Media · eliminato il')
  await row
    .getByRole('button', { name: `Ripristina nuova-${word}.jpg` })
    .click()
  await expect(row).toHaveCount(0)
  await ownerPage.goto('/cms/media')
  panel = await openMedia(ownerPage, `nuova-${word}.jpg`)
  await expect(
    panel.getByRole('textbox', { name: 'Alt · Italiano' }),
  ).toHaveValue('Un rettangolo verde acqua.')
})

test('a media deleted for good from the Cestino leaves storage', async ({
  ownerPage,
}) => {
  const name = `per-sempre-${createUniqueWord()}.jpg`
  await ownerPage.goto('/cms/media')
  await uploadFile(ownerPage, {
    name,
    mimeType: 'image/jpeg',
    buffer: await createJpegWithExif(ownerPage),
  })
  const panel = await openMedia(ownerPage, name)
  const href = await readFileHref(panel)
  expect((await ownerPage.request.get(href ?? '')).status()).toBe(200)
  await panel.getByRole('button', { name: 'Elimina', exact: true }).click()
  await ownerPage.getByRole('button', { name: 'Elimina il file' }).click()
  await expect(findRow(ownerPage, name)).toHaveCount(0)

  await ownerPage.goto('/cms/cestino')
  await ownerPage
    .getByRole('button', { name: `Elimina per sempre ${name}` })
    .click()
  const dialog = ownerPage.getByRole('dialog', {
    name: `Eliminare per sempre ${name}?`,
  })
  await dialog.getByRole('button', { name: 'Elimina per sempre' }).click()

  await expect(
    ownerPage.getByRole('listitem').filter({ hasText: name }),
  ).toHaveCount(0)
  await expect
    .poll(async () => (await ownerPage.request.get(href ?? '')).status())
    .toBe(404)
})
