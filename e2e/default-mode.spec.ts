import { expect, type Page, test } from '@playwright/test'

// Runs before the appearance spec publishes a theme: the site as it is until
// the owner chooses a mode in Tema.
test.use({ colorScheme: 'dark' })

function readScheme(page: Page) {
  return page.evaluate(() => {
    const scope = document.querySelector('body [data-astryx-theme]')
    if (scope === null) {
      throw new Error('no theme scope')
    }
    return {
      prefersDark: matchMedia('(prefers-color-scheme: dark)').matches,
      document: getComputedStyle(document.documentElement).colorScheme,
      theme: getComputedStyle(scope).colorScheme,
    }
  })
}

const LIGHT_ON_A_DARK_DEVICE = {
  prefersDark: true,
  document: 'light',
  theme: 'light',
}

test('a device in dark mode sees the light site, from the server’s first paint', async ({
  page,
  browser,
}) => {
  const noJs = await browser.newContext({
    javaScriptEnabled: false,
    colorScheme: 'dark',
  })
  const firstPaint = await noJs.newPage()
  await firstPaint.goto('/')
  expect(await readScheme(firstPaint)).toEqual(LIGHT_ON_A_DARK_DEVICE)
  await noJs.close()

  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute(
    'data-astryx-scheme',
    'light',
  )
  expect(await readScheme(page)).toEqual(LIGHT_ON_A_DARK_DEVICE)
})
