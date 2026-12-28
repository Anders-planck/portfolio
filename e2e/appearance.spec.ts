import { type Browser, expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { findBlock } from './immersive-stage.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'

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

/** Opens a section's panel from its row, where its controls are. */
async function openRow(page: Page, name: string) {
  await page
    .getByRole('button', { name: new RegExp(`^.{0,3}(${name})`) })
    .click()
}

/** Picks a family among a font's choices. */
async function setFont(page: Page, label: string, family: string) {
  await page
    .getByRole('radiogroup', { name: label })
    .getByRole('radio', { name: new RegExp(`^${family}`) })
    .click()
}

/** Publishes the draft on screen and waits for the answer. */
async function publish(page: Page) {
  // The header's; the last panel has its own at the foot.
  await page.getByRole('button', { name: 'Pubblica' }).first().click()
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
  await openRow(page, 'Scala del testo')
  await setSlider(page, 'Base', theme.base, 1)
  await setSlider(page, 'Rapporto', theme.ratio, 0.01)
  await openRow(page, 'Font Figtree|Font Inter')
  await setFont(page, 'Titoli e testo', theme.heading)
  await openRow(page, 'Forma e modalità')
  await setSlider(page, 'Moltiplicatore dei raggi', theme.radius, 0.1)
  await page.getByRole('radio', { name: theme.mode }).click()
  await publish(page)
}

async function publishMotion(
  page: Page,
  motion: {
    tempo: number
    character: string
    textStrength: number
    yaw: number
  },
) {
  await page.goto('/cms/animazioni')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Animazioni e cursore' }),
  ).toBeVisible()
  await setSlider(page, 'Tempo', motion.tempo, 0.05)
  await page.getByRole('radio', { name: motion.character }).click()
  await openRow(page, 'Magnetico')
  await setSlider(page, 'Forza sul testo', motion.textStrength, 0.01)
  await setSlider(page, 'Inclinazione · Y', motion.yaw, 1)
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
    const tokens = getComputedStyle(scope)
    return {
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
      headingFont: headingFont.replaceAll('"', ''),
      headingSize: headingStyle.fontSize,
      radius: tokens.getPropertyValue('--radius-element').trim(),
      durationFast: tokens.getPropertyValue('--duration-fast').trim(),
      tempo: tokens.getPropertyValue('--_astryx-motion-tempo').trim(),
    }
  })
}

const DARK_THEME = {
  base: 20,
  ratio: 1.35,
  heading: 'Inter',
  radius: 2,
  mode: 'Scuro',
} as const

const DEFAULT_THEME = {
  base: 16,
  ratio: 1.25,
  heading: 'Figtree',
  radius: 1,
  mode: 'Chiaro',
} as const

test('the theme the owner publishes reaches the server-rendered HTML', async ({
  ownerPage,
  request,
}) => {
  await publishTheme(ownerPage, DARK_THEME)
  const html = await (await request.get('/')).text()
  expect(html).toMatch(/<html[^>]* data-theme="dark"/)
  expect(html).toContain('--font-family-heading: Inter, ')
  // The params' stylesheet comes after the built theme's.
  const head = html.slice(0, html.indexOf('</head>'))
  expect(head.indexOf('<style data-appearance')).toBeGreaterThan(
    head.lastIndexOf('<link rel="stylesheet"'),
  )
})

test('the motion the owner publishes reaches the HTML and the Lavori gallery', async ({
  ownerPage,
  request,
  page,
}) => {
  await publishMotion(ownerPage, {
    tempo: 1.5,
    character: 'expressive',
    textStrength: 0.2,
    yaw: 5,
  })
  const html = await (await request.get('/')).text()
  expect(html).toContain('--_astryx-motion-tempo: 1.5;')
  // The row of slabs leans toward the mouse, half its published yaw halfway
  // to the right edge.
  await page.goto('/lavori')
  const row = page.locator('[data-posed]').first().locator('..')
  await expect(row).toBeVisible()
  const viewport = page.viewportSize()
  await page.mouse.move(
    ((viewport?.width ?? 0) * 3) / 4,
    (viewport?.height ?? 0) / 2,
  )
  await expect
    .poll(() => row.evaluate((element) => element.style.transform))
    .toContain('rotateY(2.5deg)')
})

/** How far "Scrivimi" and its label lean toward a pointer beside it. */
async function measureLean(browser: Browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  })
  const page = await context.newPage()
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  await waitForStillness(page)
  await scrollToProgress(page, 0.92)
  const button = page.getByRole('link', { name: 'Scrivimi' })
  await expect(button).toBeInViewport()
  const box = await button.boundingBox()
  await page.mouse.move(
    (box?.x ?? 0) + (box?.width ?? 0) + 40,
    (box?.y ?? 0) + (box?.height ?? 0) / 2,
  )
  const readShiftPx = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) =>
        Number.parseFloat(
          (element as HTMLElement).style.transform.replace('translate(', ''),
        ),
      )
  const link = 'a[href^="mailto:"]:has-text("Scrivimi")'
  await expect.poll(() => readShiftPx(link)).toBeGreaterThan(0)
  const lean = {
    button: await readShiftPx(link),
    label: await readShiftPx(`${link} [data-magnet-label]`),
  }
  await context.close()
  return lean
}

test('the published strength on text moves the label on the site', async ({
  browser,
}) => {
  const lean = await measureLean(browser)
  // Published above: 20% on the text, beside the button's 35%.
  expect(lean.label / lean.button).toBeCloseTo(0.2 / 0.35, 2)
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
    headingFont: 'Inter',
    // Radius multiplier 2 and tempo 1.5 on the built theme's 12px and 175ms.
    radius: '24px',
    durationFast: '263ms',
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
  const before = await readRenderedAppearance(open)

  await publishTheme(ownerPage, DEFAULT_THEME)
  await publishMotion(ownerPage, {
    tempo: 1,
    character: 'standard',
    textStrength: 0.12,
    yaw: 6,
  })
  await expect
    .poll(() => readRenderedAppearance(open))
    .toMatchObject({
      colorScheme: 'light',
      headingFont: 'Figtree',
      radius: '12px',
      durationFast: '175ms',
      tempo: '1',
    })
  const after = await readRenderedAppearance(open)
  // base 20 / ratio 1.35 draws a bigger heading than base 16 / ratio 1.25.
  expect(Number.parseFloat(after.headingSize)).toBeLessThan(
    Number.parseFloat(before.headingSize),
  )
  await visitor.close()
})

test('Anteprima shows the saved draft, and only to who holds its link', async ({
  ownerPage,
  context,
}) => {
  const site = await context.newPage()
  await site.goto('/')
  const published = await readRenderedAppearance(site)

  await ownerPage.goto('/cms/tema')
  await openRow(ownerPage, 'Scala del testo')
  await setSlider(ownerPage, 'Base', 20, 1)
  await openRow(ownerPage, 'Forma e modalità')
  await ownerPage.getByRole('radio', { name: 'Scuro' }).click()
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
  await expect
    .poll(async () => (await readRenderedAppearance(preview)).colorScheme)
    .toBe('dark')
  expect(
    Number.parseFloat((await readRenderedAppearance(preview)).headingSize),
  ).toBeGreaterThan(Number.parseFloat(published.headingSize))

  // The same tab, following a link of the site: the release again.
  await preview.getByRole('banner').getByRole('link').first().click()
  await expect(preview).not.toHaveURL(/anteprima/)
  await expect.poll(() => readRenderedAppearance(preview)).toEqual(published)
  await preview.goto('/')
  expect(await readRenderedAppearance(preview)).toEqual(published)
  await site.reload()
  expect(await readRenderedAppearance(site)).toEqual(published)

  // Leaves the draft as the release, for whoever comes next.
  await ownerPage.getByRole('radio', { name: 'Chiaro' }).click()
  await openRow(ownerPage, 'Scala del testo')
  await setSlider(ownerPage, 'Base', 16, 1)
  // Read back in another tab: reloading this one would drop a pending save.
  const check = await context.newPage()
  await expect(async () => {
    await check.goto('/cms/tema')
    await openRow(check, 'Scala del testo')
    await expect(check.getByRole('slider', { name: 'Base' })).toHaveAttribute(
      'aria-valuenow',
      '16',
      { timeout: 1000 },
    )
    await openRow(check, 'Forma e modalità')
    await expect(check.getByRole('radio', { name: 'Chiaro' })).toBeChecked({
      timeout: 1000,
    })
  }).toPass()
})
