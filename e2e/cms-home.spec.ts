import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { findBlock, findFrontFace, WIDE } from './immersive-stage.fixture'
import { createUniqueWord } from './unique-word.fixture'

// Publishing changes what Home shows, so these tests run one after another,
// in their own Playwright project after the specs that read Home. They put
// Home back as it was.
test.describe.configure({ mode: 'serial' })

const PERCORSO_TITLE = 'Da Ferrara, un passo alla volta.'
/** The seed's title: its line break, which Home sets on two lines. */
const PERCORSO_SEED_TITLE = 'Da Ferrara,\nun passo alla volta.'
const AI_FACE_LABEL = 'AI controllata'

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

/** Opens a chapter's panel from its row, and returns it. */
async function openChapterPanel(page: Page, name: string) {
  await page
    .getByRole('list', { name: 'Capitoli della home' })
    .getByRole('button', { name })
    .click()
  return page.getByRole('complementary', { name })
}

async function publish(page: Page) {
  await page.getByRole('button', { name: 'Pubblica' }).click()
  await expect(
    page.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
}

async function publishPercorsoTitle(page: Page, title: string) {
  await openPagesEditor(page)
  const panel = await openChapterPanel(page, 'Percorso')
  await panel.getByLabel('Titolo', { exact: true }).fill(title)
  await expectSaved(page)
  await publish(page)
}

test('Pagine e capitoli lists Home’s chapters, in the Sito group, with no axe violations', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms')
  await ownerPage.getByRole('link', { name: 'Pagine e capitoli' }).click()

  await expect(
    ownerPage
      .getByRole('list', { name: 'Capitoli della home' })
      .getByRole('listitem'),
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
  const panel = await openChapterPanel(ownerPage, 'Percorso')
  await panel.getByLabel('Titolo', { exact: true }).fill(title)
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
  await publishPercorsoTitle(ownerPage, PERCORSO_SEED_TITLE)
})

test('a chapter moves down and back up with the keyboard', async ({
  ownerPage,
}) => {
  await openPagesEditor(ownerPage)
  const panel = await openChapterPanel(ownerPage, 'AI')
  const moveDown = panel.getByRole('button', {
    name: 'Sposta giù 03 · AI',
  })
  await moveDown.focus()
  await ownerPage.keyboard.press('Enter')
  await expect(panel.getByText('Capitolo 04 della home')).toBeVisible()
  await expectSaved(ownerPage)

  await ownerPage.getByRole('button', { name: 'Sposta su 04 · AI' }).focus()
  await ownerPage.keyboard.press('Enter')
  await expect(panel.getByText('Capitolo 03 della home')).toBeVisible()
  await expect(
    ownerPage.getByRole('button', { name: 'Sposta giù 03 · AI' }),
  ).toBeVisible()
  await expectSaved(ownerPage)
})

async function publishAiFaceLabel(page: Page, label: string) {
  await page.goto('/cms/scena')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Scena 3D' }),
  ).toBeVisible()
  await page
    .getByRole('list', { name: 'Facce' })
    .getByRole('button')
    .nth(3)
    .click()
  await page
    .getByRole('complementary')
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
  // The face is on the Block (the chapter's own list is for the linear layout).
  await expect(
    ownerPage.getByRole('group', { name: 'Blocco' }).getByText(label),
  ).toBeAttached()

  // Put Home back as it was.
  await publishAiFaceLabel(ownerPage, AI_FACE_LABEL)
})

const HOME_CHAPTER_TITLES = [
  'Gli strati dello stesso lavoro.',
  'Ogni lastra è un progetto.',
  'Gli agenti propongono, io rivedo.',
  PERCORSO_TITLE,
  'Parliamo del tuo progetto.',
]

async function readHomeChapterTitles(page: Page) {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Software Engineer.' }),
  ).toBeVisible()
  // As read on screen: a title's lines are set on their own lines.
  return page
    .getByRole('heading', { level: 2 })
    .evaluateAll((headings) =>
      headings.map((heading) =>
        (heading as HTMLElement).innerText.replaceAll(/\s+/g, ' '),
      ),
    )
}

test('reordering a chapter and publishing changes the order on Home after a reload', async ({
  ownerPage,
}) => {
  await openPagesEditor(ownerPage)
  const panel = await openChapterPanel(ownerPage, 'Percorso')
  await panel.getByRole('button', { name: 'Sposta su 04 · Percorso' }).click()
  await expect(panel.getByText('Capitolo 03 della home')).toBeVisible()
  await expectSaved(ownerPage)
  expect(await readHomeChapterTitles(ownerPage)).toEqual(HOME_CHAPTER_TITLES)

  await openPagesEditor(ownerPage)
  await publish(ownerPage)
  expect(await readHomeChapterTitles(ownerPage)).toEqual([
    ...HOME_CHAPTER_TITLES.slice(0, 2),
    PERCORSO_TITLE,
    'Gli agenti propongono, io rivedo.',
    'Parliamo del tuo progetto.',
  ])

  // Put Home back as it was.
  await openPagesEditor(ownerPage)
  await openChapterPanel(ownerPage, 'Percorso')
  await ownerPage
    .getByRole('button', { name: 'Sposta giù 03 · Percorso' })
    .click()
  await expectSaved(ownerPage)
  await publish(ownerPage)
  expect(await readHomeChapterTitles(ownerPage)).toEqual(HOME_CHAPTER_TITLES)
})

async function setPercorsoVisible(page: Page, isVisible: boolean) {
  await openPagesEditor(page)
  const panel = await openChapterPanel(page, 'Percorso')
  const visible = panel.getByRole('switch', { name: 'Visibile' })
  if ((await visible.isChecked()) !== isVisible) {
    await visible.click()
    await expectSaved(page)
  }
  await publish(page)
}

test('hiding a chapter and publishing takes it off Home', async ({
  ownerPage,
}) => {
  await setPercorsoVisible(ownerPage, false)
  expect(await readHomeChapterTitles(ownerPage)).toEqual(
    HOME_CHAPTER_TITLES.filter((title) => title !== PERCORSO_TITLE),
  )

  // Put Home back as it was.
  await setPercorsoVisible(ownerPage, true)
  expect(await readHomeChapterTitles(ownerPage)).toEqual(HOME_CHAPTER_TITLES)
})

test('a chapter with no eyebrow is named in the index by its title, on one cut line', async ({
  ownerPage,
}) => {
  const title = 'Da Ferrara a Bologna, un passo alla volta.'
  await openPagesEditor(ownerPage)
  const panel = await openChapterPanel(ownerPage, 'Percorso')
  await panel.getByLabel('Titolo', { exact: true }).fill(title)
  // Last: the panel is named by the eyebrow.
  await panel.getByLabel('Occhiello').fill('')
  await expectSaved(ownerPage)
  await publish(ownerPage)

  await ownerPage.setViewportSize(WIDE)
  await ownerPage.goto('/')
  const name = ownerPage
    .getByRole('navigation', { name: 'Capitoli' })
    .getByRole('button', { name: title })
    .locator('> :first-child')
  await expect(name).toBeVisible()
  // One line, cut at the index name's width: the text runs past its box.
  expect(
    await name.evaluate((element) => ({
      lines: Math.round(
        element.getBoundingClientRect().height /
          Number.parseFloat(getComputedStyle(element).lineHeight),
      ),
      isCut: element.scrollWidth > element.clientWidth,
      // Layout lays boxes out in 1/64 px units, so the width is the limit
      // rounded to one of them.
      isAtLimit:
        Math.abs(
          element.getBoundingClientRect().width -
            Number.parseFloat(getComputedStyle(element).maxWidth),
        ) <
        1 / 64,
    })),
  ).toEqual({ lines: 1, isCut: true, isAtLimit: true })

  // Put Home back as it was.
  await openPagesEditor(ownerPage)
  // With no eyebrow the CMS row names the chapter by its number.
  const restored = await openChapterPanel(ownerPage, 'capitolo 04 senza nome')
  await restored.getByLabel('Titolo', { exact: true }).fill(PERCORSO_SEED_TITLE)
  await restored.getByLabel('Occhiello').fill('Percorso')
  await expectSaved(ownerPage)
  await publish(ownerPage)
})

async function publishBlockSize(page: Page, size: 'Medio' | 'Grande') {
  await page.goto('/cms/scena')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Scena 3D' }),
  ).toBeVisible()
  await page.getByRole('button', { name: /Misure/ }).click()
  await page
    .getByRole('radiogroup', { name: 'Grandezza' })
    .getByRole('radio', { name: size })
    .click()
  await expectSaved(page)
  await publish(page)
}

/** The front face's width once the Block has stopped easing into its pose. */
async function readFrontFaceWidth(page: Page) {
  await page.setViewportSize(WIDE)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  let width = 0
  await expect
    .poll(async () => {
      const previous = width
      width = (await findFrontFace(page).boundingBox())?.width ?? 0
      return width > 0 && width === previous
    })
    .toBe(true)
  return width
}

test('a scene setting is saved, published and shown on Home', async ({
  ownerPage,
}) => {
  const mediumWidth = await readFrontFaceWidth(ownerPage)

  await publishBlockSize(ownerPage, 'Grande')
  expect(await readFrontFaceWidth(ownerPage)).toBeGreaterThan(mediumWidth)

  // Put Home back as it was.
  await publishBlockSize(ownerPage, 'Medio')
  expect(await readFrontFaceWidth(ownerPage)).toBeCloseTo(mediumWidth, 0)
})
