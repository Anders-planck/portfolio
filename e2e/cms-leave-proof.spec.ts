import { expect, type Locator, type Page } from '@playwright/test'

import { openProjectSection } from './cms-editor'
import { removeProject } from './cms-project-rows'
import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

// Plan Q-D10: a text typed and left by Back or Reload, ten times each, is
// never lost unseen. Each time it is saved, or the CMS's question or the
// browser's warning came up.
test.describe.configure({ mode: 'serial' })

const TIMES = 10

type Outcome = 'saved' | 'asked' | 'warned'

/** A small PNG drawn by the browser, uploaded through the header's button. */
async function uploadImage(page: Page, name: string) {
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 20
    canvas.height = 20
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/png')
    })
    return blob === null ? [] : [...new Uint8Array(await blob.arrayBuffer())]
  })
  const fileChooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Carica un file' }).click()
  await (
    await fileChooser
  ).setFiles({ name, mimeType: 'image/png', buffer: Buffer.from(bytes) })
  await expect(page.getByText(`${name} caricato.`)).toBeVisible()
}

/**
 * Back from the screen: saved and gone, or the CMS asked (then «Resta»). The
 * address changes at once, while the CMS still saves: only the field leaving
 * the page says the screen is gone.
 */
async function goBack(page: Page, field: Locator): Promise<Outcome> {
  const question = page.getByRole('dialog', { name: 'Uscire senza salvare?' })
  await page.goBack()
  await expect
    .poll(
      async () => (await question.isVisible()) || (await field.count()) === 0,
    )
    .toBe(true)
  if (await question.isVisible()) {
    await question.getByRole('button', { name: 'Resta' }).click()
    return 'asked'
  }
  return 'saved'
}

/**
 * Reload: the browser warned, or the page simply reloaded. Every warning is
 * accepted, so the reload goes on; `warnings` counts them.
 */
function watchWarnings(page: Page) {
  const warnings = { count: 0 }
  page.on('dialog', (dialog) => {
    if (dialog.type() === 'beforeunload') {
      warnings.count += 1
    }
    void dialog.accept()
  })
  return async (): Promise<Outcome> => {
    const before = warnings.count
    await page.reload()
    return warnings.count > before ? 'warned' : 'saved'
  }
}

/** How each time ended, written to the log as `Q-D10 <screen>: …`. */
function createTally(screen: string) {
  const counts: Record<Outcome, number> = { saved: 0, asked: 0, warned: 0 }
  return {
    count: (outcome: Outcome) => {
      counts[outcome] += 1
      return outcome
    },
    write: () => {
      process.stdout.write(
        `Q-D10 ${screen}: saved ${String(counts.saved)}, asked ${String(counts.asked)}, warned ${String(counts.warned)}\n`,
      )
    },
  }
}

/** What a 'saved' outcome claims: the text is there once the screen is back. */
async function expectKept(field: () => Promise<Locator>, text: string) {
  await expect(await field()).toHaveValue(text)
}

test('an alt left by Back or Reload is saved, or asked about', async ({
  ownerPage,
}) => {
  const reload = watchWarnings(ownerPage)
  const tally = createTally('Alt')
  const name = `prova-${createUniqueWord()}.png`
  await ownerPage.goto('/cms/media')
  await uploadImage(ownerPage, name)
  const openAlt = async () => {
    await ownerPage
      .getByRole('list', { name: 'Media caricati' })
      .getByRole('listitem')
      .filter({ hasText: name })
      .getByRole('button')
      .click()
    return ownerPage
      .getByRole('complementary', { name })
      .getByRole('textbox', { name: 'Alt · English' })
  }

  for (let time = 0; time < TIMES; time += 1) {
    await ownerPage.goto('/cms')
    await ownerPage.getByRole('link', { name: 'Media' }).click()
    const text = `Back ${'abcdefghij'.charAt(time)}`
    const field = await openAlt()
    await field.fill(text)
    if (tally.count(await goBack(ownerPage, field)) === 'saved') {
      await ownerPage.goto('/cms/media')
      await expectKept(openAlt, text)
    }
  }
  for (let time = 0; time < TIMES; time += 1) {
    await ownerPage.goto('/cms/media')
    const text = `Reload ${'abcdefghij'.charAt(time)}`
    await (await openAlt()).fill(text)
    if (tally.count(await reload()) === 'saved') {
      await expectKept(openAlt, text)
    }
  }
  tally.write()
})

/**
 * A new project with an Italian title, and the opener of its title's English.
 * Back and Reload each get their own: twenty page loads in one test outlast
 * its time on a slow runner.
 */
async function createProjectToTranslate(page: Page) {
  const title = `Prova ${createUniqueWord()}`
  await page.goto('/cms/progetti')
  await page.getByRole('button', { name: 'Nuovo progetto' }).click()
  await expect(page).toHaveURL(/\/cms\/progetti\/p-/)
  await openProjectSection(page, 'Scheda')
  await page.getByLabel('Titolo', { exact: true }).fill(title)
  await expect(
    page.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  const openEnglish = async () => {
    await page
      .getByRole('button', { name: new RegExp(`${title} in EN`) })
      .click()
    return page
      .getByRole('region', { name: 'Titolo', exact: true })
      .getByRole('textbox', { name: 'Inglese' })
  }
  return { title, openEnglish }
}

test('a translation left by Back is saved, or asked about', async ({
  ownerPage,
}) => {
  const tally = createTally('Traduzioni, Back')
  const { title, openEnglish } = await createProjectToTranslate(ownerPage)

  for (let time = 0; time < TIMES; time += 1) {
    await ownerPage.goto('/cms')
    await ownerPage.getByRole('link', { name: 'Traduzioni' }).click()
    const text = `Back ${'abcdefghij'.charAt(time)}`
    const field = await openEnglish()
    await field.fill(text)
    if (tally.count(await goBack(ownerPage, field)) === 'saved') {
      await ownerPage.goto('/cms/traduzioni')
      await expectKept(openEnglish, text)
    }
  }

  tally.write()
  await ownerPage.goto('/cms/progetti')
  await removeProject(ownerPage, title)
})

test('a translation left by Reload is saved, or asked about', async ({
  ownerPage,
}) => {
  const reload = watchWarnings(ownerPage)
  const tally = createTally('Traduzioni, Reload')
  const { title, openEnglish } = await createProjectToTranslate(ownerPage)

  for (let time = 0; time < TIMES; time += 1) {
    await ownerPage.goto('/cms/traduzioni')
    const text = `Reload ${'abcdefghij'.charAt(time)}`
    await (await openEnglish()).fill(text)
    if (tally.count(await reload()) === 'saved') {
      await expectKept(openEnglish, text)
    }
  }

  tally.write()
  await ownerPage.goto('/cms/progetti')
  await removeProject(ownerPage, title)
})
