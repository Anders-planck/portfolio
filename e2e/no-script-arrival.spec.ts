import { expect, test } from '@playwright/test'

/**
 * Without scripts there is no immersive state: Home is laid out linearly, as
 * on a phone, so an anchor shows its chapter alone, never the Hero beside a
 * Block already in another chapter's arrangement.
 */
test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } })

for (const { path, title } of [
  { path: '/#lavori', title: /^Ogni lastra è un progetto\.$/ },
  { path: '/#discipline', title: /^Gli strati\s*dello stesso lavoro\.$/ },
]) {
  test(`${path} without scripts shows its chapter, not the Hero`, async ({
    page,
  }) => {
    await page.goto(path)

    await expect(page.getByRole('heading', { name: title })).toBeInViewport()
    await expect(
      page.locator('section#hero').getByRole('heading'),
    ).not.toBeInViewport()
    await expect(
      page.getByText('Scorri per smontare il blocco'),
    ).not.toBeInViewport()
  })
}
