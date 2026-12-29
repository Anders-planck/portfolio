import { expect, test } from '@playwright/test'

test('the tab and the home screen show the portrait’s face', async ({
  page,
  request,
}) => {
  await page.goto('/en')

  for (const [rel, href] of [
    ['icon', '/favicon.ico'],
    ['icon', '/icon-32.png'],
    ['icon', '/icon-16.png'],
    ['apple-touch-icon', '/apple-touch-icon.png'],
  ] as const) {
    await expect(
      page.locator(`head link[rel="${rel}"][href="${href}"]`),
    ).toHaveCount(1)
    const response = await request.get(href)
    expect(response.status(), href).toBe(200)
    expect(response.headers()['content-type'], href).toMatch(/^image\//)
  }
})
