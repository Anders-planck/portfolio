import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

// Publishing changes what Home shows, so these tests run one after another.
test.describe.configure({ mode: 'serial' })

/** The contact link text is on Home and no other test checks it. */
const CONTACT_LABEL = 'Testo del pulsante di contatto'

/**
 * The contact label Home shows now: what the tests put back. Read from the
 * published page, not the draft, so a run that stopped half-way never leaves
 * its own label behind.
 */
async function readPublishedContactLabel(page: Page) {
  await page.goto('/')
  const contactLink = page
    .getByRole('main')
    .locator('a[href^="mailto:"]')
    .first()
  return (await contactLink.textContent())?.trim() ?? ''
}

async function openProfileEditor(page: Page) {
  await page.goto('/cms/profilo')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Profilo' }),
  ).toBeVisible()
}

/** The Profile with "Contatti e link" open in the panel. */
async function openProfileContacts(page: Page) {
  await openProfileEditor(page)
  await page.getByRole('button', { name: /Contatti e link/ }).click()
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

async function publishContactLabel(page: Page, contactLabel: string) {
  await page.getByLabel(CONTACT_LABEL).fill(contactLabel)
  await expectSaved(page)
  await page.getByRole('button', { name: 'Pubblica', exact: true }).click()
  await expect(
    page.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
}

test('an anonymous visitor of /cms sees Accesso and nothing else', async ({
  page,
}) => {
  await page.goto('/cms/profilo')

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Accedi per modificare il sito',
    }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Accedi con GitHub' }),
  ).toBeVisible()
  await expect(page.getByLabel(CONTACT_LABEL)).toHaveCount(0)
  expect(
    await page.locator('meta[name="robots"]').getAttribute('content'),
  ).toBe('noindex, nofollow')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('the owner lands on Panoramica inside the CMS shell', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms')

  await expect(
    ownerPage.getByRole('heading', { level: 1, name: 'Panoramica' }),
  ).toBeVisible()
  for (const group of ['Contenuti', 'Sito', 'Qualità']) {
    await expect(ownerPage.getByText(group, { exact: true })).toBeVisible()
  }
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

test('the owner opens Fonti from the Qualità group', async ({ ownerPage }) => {
  await ownerPage.goto('/cms')
  // The menu's: the overview's own tile leads there too, once it has loaded.
  await ownerPage
    .getByRole('navigation')
    .getByRole('link', { name: 'Fonti dei numeri' })
    .click()

  await expect(
    ownerPage.getByRole('heading', { level: 1, name: 'Fonti dei numeri' }),
  ).toBeVisible()
  await expect(ownerPage).toHaveURL(/\/cms\/fonti$/)
  expect(
    (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
  ).toEqual([])
})

test('the owner edits the Profile, it saves itself, and publishing puts it on Home', async ({
  ownerPage,
}) => {
  const originalLabel = await readPublishedContactLabel(ownerPage)
  await openProfileContacts(ownerPage)
  const editedLabel = `Scrivimi ${createUniqueWord()}`

  await publishContactLabel(ownerPage, editedLabel)
  await ownerPage.goto('/')
  await expect(ownerPage.getByRole('link', { name: editedLabel })).toBeVisible()

  // Put Home back as it was.
  await openProfileContacts(ownerPage)
  await publishContactLabel(ownerPage, originalLabel)
})

/** Adds or removes a reserved term in Regole and waits for the answer. */
async function submitReservedTerm(
  page: Page,
  term: string,
  action: 'Aggiungi' | 'Rimuovi',
  answer: string,
) {
  await page.goto('/cms/regole')
  await page.getByLabel('Termine').fill(term)
  await page.getByRole('button', { name: action }).click()
  await expect(page.getByText(answer)).toBeVisible()
}

test('a reserved term in the Profile shows in its checks and blocks the publish', async ({
  ownerPage,
}) => {
  // A synthetic term, unique to this run: real terms never enter the repo.
  const word = createUniqueWord()
  const term = `zorp${word}`
  const originalLabel = await readPublishedContactLabel(ownerPage)
  try {
    await submitReservedTerm(ownerPage, term, 'Aggiungi', 'Termine aggiunto.')
    await openProfileContacts(ownerPage)
    // Written another way: case and a hyphen never hide a term.
    await ownerPage.getByLabel(CONTACT_LABEL).fill(`Scrivimi ZORP-${word}`)
    await expectSaved(ownerPage)
    await ownerPage.getByRole('button', { name: /Controlli/ }).click()
    await expect(
      ownerPage.getByText(
        'Qui c’è un termine riservato: riscrivi il testo senza.',
      ),
    ).toBeVisible()
    await ownerPage
      .getByRole('button', { name: 'Pubblica', exact: true })
      .click()
    await expect(
      ownerPage.getByText('Pubblicazione bloccata dai controlli'),
    ).toBeVisible()
    await ownerPage.goto('/')
    await expect(
      ownerPage.getByRole('link', { name: originalLabel }),
    ).toBeVisible()
  } finally {
    // Put the terms and the draft back as they were, even when a step failed,
    // so a retry starts clean. The term goes first: it matters most.
    try {
      await submitReservedTerm(ownerPage, term, 'Rimuovi', 'Termine rimosso.')
    } finally {
      await openProfileContacts(ownerPage)
      await ownerPage.getByLabel(CONTACT_LABEL).fill(originalLabel)
      await expectSaved(ownerPage)
    }
  }
})

test('a draft edit stays off Home until it is published', async ({
  ownerPage,
}) => {
  const originalLabel = await readPublishedContactLabel(ownerPage)
  await openProfileContacts(ownerPage)
  const draftLabel = `Bozza ${createUniqueWord()}`

  await ownerPage.getByLabel(CONTACT_LABEL).fill(draftLabel)
  await expectSaved(ownerPage)
  await ownerPage.goto('/')
  await expect(
    ownerPage.getByRole('link', { name: originalLabel }),
  ).toBeVisible()

  await openProfileContacts(ownerPage)
  await expect(ownerPage.getByLabel(CONTACT_LABEL)).toHaveValue(draftLabel)
  await ownerPage.getByLabel(CONTACT_LABEL).fill(originalLabel)
  await expectSaved(ownerPage)
})

test.describe('Panoramica on a narrow phone', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('no header action is cut at any width from 320 to 400', async ({
    ownerPage,
  }) => {
    await ownerPage.setViewportSize({ width: 320, height: 700 })
    await ownerPage.goto('/cms')
    const actions = ownerPage
      .getByRole('main')
      .locator('header')
      .getByRole('link')
    await expect(actions).toHaveCount(2)
    for (let width = 320; width <= 400; width += 1) {
      await ownerPage.setViewportSize({ width, height: 700 })
      // Polled: the screen redraws a frame or two after the resize.
      await expect
        .poll(
          () =>
            actions.evaluateAll((links) => ({
              rows: new Set(
                links.map((link) => link.getBoundingClientRect().top),
              ).size,
              isCut: links.some((link) =>
                [link, ...link.querySelectorAll('*')].some(
                  (element) =>
                    element.scrollWidth > element.clientWidth &&
                    getComputedStyle(element).overflowX !== 'visible',
                ),
              ),
            })),
          { message: `at ${String(width)}px` },
        )
        // One per row under 384px, side by side from there on.
        .toEqual({ rows: width < 384 ? 2 : 1, isCut: false })
    }
  })
})
