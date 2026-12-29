import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'

const WIDE = { width: 1280, height: 720 }
const NARROW = { width: 390, height: 844 }

for (const [layout, viewport] of [
  ['wide', WIDE],
  ['narrow', NARROW],
] as const) {
  for (const path of ['/', '/en', '/fr/pagina-che-non-esiste']) {
    test(`${path} has no axe violations in the ${layout} layout`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      await page.goto(path)
      await expect(page.getByRole('banner')).toBeVisible()
      await waitForEntrances(page)
      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    })
  }
}

test('the header marks the section on screen with aria-current', async ({
  page,
}) => {
  await page.setViewportSize(WIDE)
  await page.goto('/lavori/bussola')
  const navigation = page.getByRole('navigation', {
    name: 'Navigazione principale',
  })
  await expect(
    navigation.getByRole('link', { name: 'Lavori' }),
  ).toHaveAttribute('aria-current', 'page')
  await expect(
    navigation.getByRole('link', { name: 'Note' }),
  ).not.toHaveAttribute('aria-current')
})

test('under 1024px the sections move into the menu', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 720 })
  await page.goto('/en')
  const banner = page.getByRole('banner')
  await expect(banner.getByRole('link', { name: 'Work' })).toBeHidden()
  await expect(async () => {
    await banner.getByRole('button', { name: 'Open the menu' }).click()
    await expect(
      page.getByRole('menu').getByRole('menuitem', { name: 'Work' }),
    ).toBeVisible({ timeout: 500 })
  }).toPass()
})

test('a page is server-rendered with canonical, hreflang and Open Graph', async ({
  request,
}) => {
  const html = await (await request.get('/fr')).text()
  const head = html.slice(0, html.indexOf('</head>'))
  expect(head).toContain('<html lang="fr"')
  // The public origin of wrangler.jsonc, whatever host answers.
  expect(head).toContain(
    '<link rel="canonical" href="https://planck-anders.com/fr"',
  )
  for (const [hrefLang, path] of [
    ['it', '/'],
    ['en', '/en'],
    ['fr', '/fr'],
    ['de', '/de'],
    ['x-default', '/'],
  ] as const) {
    expect(head).toMatch(
      new RegExp(
        `<link rel="alternate" hrefLang="${hrefLang}" href="https://planck-anders\\.com${path}"`,
        'i',
      ),
    )
  }
  expect(head).toContain('<meta property="og:locale" content="fr_FR"')
  // This host is not the production one, so it stays out of search results.
  expect(head).toContain('<meta name="robots" content="noindex"')
  expect(head).toContain(
    '<meta name="description" content="Frontend et full-stack en TypeScript."',
  )
})
