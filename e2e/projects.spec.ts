import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { findBlock, NARROW, WIDE } from './immersive-stage.fixture'
import { waitForEntrances } from './stillness.fixture'

// The Convex webServer seeds the nine projects once (convex/model/projects/
// seed.ts); the CMS specs only create, move and delete drafts they put back,
// so nothing here depends on their order.

const SLAB_COUNT = 9

function findSlabs(page: Page) {
  return page
    .getByRole('region', { name: 'Lastre dei lavori' })
    .getByRole('listitem')
}

// The details of a slab that is not in the middle fade out; axe must not
// read them half way.
async function waitForFadesToEnd(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) => animation.playState === 'running').length,
      ),
    )
    .toBe(0)
}

test('Lavori lists the nine projects as slab links in project order', async ({
  page,
}) => {
  await page.setViewportSize(NARROW)
  await page.goto('/lavori')

  await expect(
    page.getByRole('heading', { level: 1, name: 'Lavori' }),
  ).toBeVisible()
  const links = findSlabs(page).getByRole('link')
  await expect(links).toHaveCount(SLAB_COUNT)
  expect(
    await links.evaluateAll((elements) =>
      elements.slice(0, 3).map((element) => element.getAttribute('href')),
    ),
  ).toEqual(['/lavori/madisoft', '/lavori/sdk', '/lavori/expo'])
})

test('every slab has its line and proof in a description, visible or not', async ({
  page,
}) => {
  await page.setViewportSize(NARROW)
  await page.goto('/lavori')

  const link = page.getByRole('link', { name: /SDK e-receipts/ })
  const describedBy = await link.getAttribute('aria-describedby')
  await expect(page.locator(`[id="${String(describedBy)}"]`)).not.toBeEmpty()
})

test('on a narrow screen Lavori is a plain list, with no axe violations', async ({
  page,
}) => {
  await page.setViewportSize(NARROW)
  await page.goto('/lavori')

  await expect(findSlabs(page)).toHaveCount(SLAB_COUNT)
  await waitForEntrances(page)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('in the immersive layout the page is as long as its slabs ask, and a filter shortens it', async ({
  page,
}) => {
  await page.setViewportSize(WIDE)
  await page.goto('/lavori')
  const gallery = page.getByRole('region', { name: 'Lastre dei lavori' })
  await expect(gallery).toBeVisible()
  const fullHeight = (await gallery.boundingBox())?.height ?? 0

  // A click before the page hydrates does nothing, so it is repeated.
  const filter = page.getByRole('radio', { name: 'Open source' })
  await expect(async () => {
    await filter.click()
    await expect(filter).toBeChecked({ timeout: 500 })
  }).toPass()

  await expect(findSlabs(page)).toHaveCount(2)
  await expect
    .poll(async () => (await gallery.boundingBox())?.height ?? Infinity)
    .toBeLessThan(fullHeight)
  await waitForFadesToEnd(page)
  await waitForEntrances(page)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('focusing a slab scrolls it to the middle and shows its details', async ({
  page,
}) => {
  await page.setViewportSize(WIDE)
  await page.goto('/lavori')
  await expect(
    page.getByRole('region', { name: 'Lastre dei lavori' }),
  ).toBeVisible()

  const slab = findSlabs(page).nth(3)
  await slab.getByRole('link').focus()

  await expect(slab).toHaveAttribute('data-centred', 'true')
  await expect
    .poll(async () => {
      const box = await slab.boundingBox()
      return box === null ? Infinity : Math.abs(box.x + box.width / 2 - 640)
    })
    .toBeLessThan(40)
})

test('with reduced motion Lavori is the plain list', async ({ browser }) => {
  const context = await browser.newContext({
    reducedMotion: 'reduce',
    viewport: WIDE,
  })
  const page = await context.newPage()
  await page.goto('/lavori')

  await expect(findSlabs(page)).toHaveCount(SLAB_COUNT)
  const position = await findSlabs(page)
    .first()
    .evaluate((element) => getComputedStyle(element).position)
  expect(position).not.toBe('absolute')
  await context.close()
})

test('a project page has its chapters, position, breadcrumb and neighbours, with no axe violations', async ({
  page,
}) => {
  await page.setViewportSize(WIDE)
  await page.goto('/lavori/expo')

  await expect(findBlock(page)).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Expo Mutual TLS' }),
  ).toBeVisible()
  await expect(page.getByText('3 / 9')).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Percorso di navigazione' }),
  ).toContainText('Lavori')
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(5)
  await waitForEntrances(page)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('the last chapter opens the next project', async ({ page }) => {
  await page.setViewportSize(NARROW)
  await page.goto('/lavori/expo')

  await page.getByRole('link', { name: /^Apri .* →$/ }).click()

  await expect(page).toHaveURL(/\/lavori\/pizzeria$/)
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Ordini da QR per una pizzeria',
    }),
  ).toBeVisible()
})

test('a reserved project tells the method and not the product', async ({
  page,
}) => {
  await page.setViewportSize(NARROW)
  await page.goto('/lavori/madisoft')

  await expect(page.getByText('Progetto riservato')).toBeVisible()
  await expect(
    page.getByText('Non ne parlo: riguarda il prodotto, che è riservato.'),
  ).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Link del progetto' }),
  ).toHaveCount(0)
})

test('an unknown project is the 404 page', async ({ request }) => {
  const response = await request.get('/lavori/non-esiste')
  expect(response.status()).toBe(404)
})
