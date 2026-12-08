import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'

// Publishing an appearance changes global state, so these tests run one
// after another and the last one puts the defaults back.
test.describe.configure({ mode: 'serial' })

/**
 * Moves a slider of the CMS to `value` with the arrow keys, `step` at a time
 * (the keyboard is how a slider is set without guessing pixels).
 */
async function setSlider(
  page: Page,
  label: string,
  value: number,
  step: number,
) {
  const slider = page.getByRole('slider', { name: label })
  await slider.focus()
  const current = Number(await slider.getAttribute('aria-valuenow'))
  const presses = Math.round((value - current) / step)
  await slider.press(presses > 0 ? 'ArrowRight' : 'ArrowLeft', {
    delay: 0,
  })
  for (let press = 1; press < Math.abs(presses); press += 1) {
    await slider.press(presses > 0 ? 'ArrowRight' : 'ArrowLeft')
  }
}

async function setText(page: Page, label: string, value: string) {
  const field = page.getByLabel(label, { exact: true })
  await field.fill(value)
  await field.press('Tab')
}

/** Publishes the draft on screen and waits for the answer. */
async function publish(page: Page) {
  await page.getByRole('button', { name: 'Pubblica' }).click()
  await expect(
    page.getByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeVisible()
}

async function publishTheme(
  page: Page,
  theme: {
    base: number
    ratio: number
    heading: string
    radius: number
    mode: 'Chiaro' | 'Scuro' | 'Automatica'
  },
) {
  await page.goto('/cms/tema')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Tema e tipografia' }),
  ).toBeVisible()
  await setSlider(page, 'Base', theme.base, 1)
  await setSlider(page, 'Rapporto', theme.ratio, 0.01)
  await setText(page, 'Titoli', theme.heading)
  await setSlider(page, 'Moltiplicatore dei raggi', theme.radius, 0.1)
  await page.getByRole('radio', { name: theme.mode }).click()
  await publish(page)
}

async function publishMotion(
  page: Page,
  motion: { tempo: number; character: string; ring: number; yaw: number },
) {
  await page.goto('/cms/animazioni')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Animazioni e cursore' }),
  ).toBeVisible()
  await setSlider(page, 'Tempo', motion.tempo, 0.05)
  await page.getByRole('radio', { name: motion.character }).click()
  await setSlider(page, 'Diametro: testo e spazio vuoto', motion.ring, 1)
  await setSlider(page, 'Inclinazione schede · Y', motion.yaw, 1)
  await publish(page)
}

/** What the page draws with, read from the browser's computed styles. */
function readRenderedAppearance(page: Page) {
  return page.evaluate(() => {
    const scope = document.querySelector('body [data-astryx-theme]')
    const heading = document.querySelector('h1')
    if (scope === null || heading === null) {
      throw new Error('no theme scope or heading')
    }
    const headingStyle = getComputedStyle(heading)
    const [headingFont = ''] = headingStyle.fontFamily.split(',')
    return {
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
      headingFont: headingFont.replaceAll('"', ''),
      tempo: getComputedStyle(scope)
        .getPropertyValue('--_astryx-motion-tempo')
        .trim(),
    }
  })
}

const DARK_THEME = {
  base: 20,
  ratio: 1.35,
  heading: 'Georgia',
  radius: 2,
  mode: 'Scuro',
} as const

const DEFAULT_THEME = {
  base: 16,
  ratio: 1.25,
  heading: 'Figtree',
  radius: 1,
  mode: 'Automatica',
} as const

test('the theme the owner publishes reaches the server-rendered HTML', async ({
  ownerPage,
  request,
}) => {
  await publishTheme(ownerPage, DARK_THEME)
  const html = await (await request.get('/')).text()
  expect(html).toMatch(/<html[^>]* data-theme="dark"/)
  expect(html).toContain('--font-family-heading: Georgia, ')
  // The params' stylesheet comes after the built theme's.
  const head = html.slice(0, html.indexOf('</head>'))
  expect(head.indexOf('<style data-appearance')).toBeGreaterThan(
    head.lastIndexOf('<link rel="stylesheet"'),
  )
})

test('the motion the owner publishes reaches the HTML and the site variables', async ({
  ownerPage,
  request,
}) => {
  await publishMotion(ownerPage, {
    tempo: 1.5,
    character: 'expressive',
    ring: 40,
    yaw: 5,
  })
  const html = await (await request.get('/')).text()
  expect(html).toContain('--_astryx-motion-tempo: 1.5;')
  expect(html).toContain('--site-cursor-ring: 40px')
  expect(html).toContain('--site-card-tilt-yaw: 5deg')
})

test('the first paint already has the params, and hydration keeps them', async ({
  browser,
}) => {
  // Without JavaScript the page shows exactly what the server sent: if the
  // params are there, nothing changes them at hydration, so nothing flashes.
  const noJs = await browser.newContext({ javaScriptEnabled: false })
  const staticPage = await noJs.newPage()
  await staticPage.goto('/')
  const firstPaint = await readRenderedAppearance(staticPage)
  await noJs.close()
  expect(firstPaint).toMatchObject({
    colorScheme: 'dark',
    headingFont: 'Georgia',
    tempo: '1.5',
  })

  const context = await browser.newContext()
  const page = await context.newPage()
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute(
    'data-astryx-scheme',
    'dark',
  )
  expect(await readRenderedAppearance(page)).toEqual(firstPaint)
  expect(errors).toEqual([])
  await context.close()
})

test('a font that could break out of the CSS saves but blocks the publish', async ({
  ownerPage,
  request,
}) => {
  await ownerPage.goto('/cms/tema')
  await setText(ownerPage, 'Titoli', 'Georgia; } body { display: none')
  await ownerPage.getByRole('button', { name: 'Pubblica' }).click()
  await expect(
    ownerPage.getByText('Pubblicazione bloccata dai controlli'),
  ).toBeVisible()
  const html = await (await request.get('/')).text()
  expect(html).not.toContain('display: none')
  expect(html).toContain('--font-family-heading: Georgia, ')
})

test('a publish restyles an open page without a reload, and the defaults come back', async ({
  ownerPage,
  browser,
}) => {
  const visitor = await browser.newContext()
  const open = await visitor.newPage()
  await open.goto('/')
  await expect(open.locator('html')).toHaveAttribute(
    'data-astryx-scheme',
    'dark',
  )

  await publishTheme(ownerPage, DEFAULT_THEME)
  await publishMotion(ownerPage, {
    tempo: 1,
    character: 'standard',
    ring: 32,
    yaw: 8,
  })
  await expect
    .poll(() => readRenderedAppearance(open))
    .toMatchObject({ headingFont: 'Figtree', tempo: '1' })
  await visitor.close()
})
