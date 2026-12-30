import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { waitForEntrances } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'
import { VIEWPORT } from './visual/page-fidelity'

/**
 * Every portrait strip the page has asked for so far, but the offline
 * notice's: it comes after every page, to be there without a network.
 */
function recordStrips(page: Page) {
  const strips: string[] = []
  page.on('request', (request) => {
    const match = /\/ritratto\/a-([\w-]+)\.webp$/.exec(request.url())
    if (match?.[1] !== undefined && match[1] !== 'rete') {
      strips.push(match[1])
    }
  })
  return strips
}

test('the Home portrait changes gesture with the chapter, loading each strip only then', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  const strips = recordStrips(page)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  const portrait = page.locator('[data-ritratto]').filter({ visible: true })
  await expect(portrait).toHaveAttribute('data-ritratto', 'lavora')
  await expect(portrait).toHaveAttribute('aria-hidden', 'true')
  await page.waitForLoadState('networkidle')
  expect(strips).toEqual(['lavora'])

  for (const [progress, gesture] of [
    [0.24, 'numeri'],
    [0.43, 'indica'],
    [0.61, 'scrive'],
    [0.77, 'mappa'],
    [0.92, 'ciao'],
  ] as const) {
    await scrollToProgress(page, progress)
    await expect(portrait).toHaveAttribute('data-ritratto', gesture)
  }
  expect(strips).not.toContain('posta')
})

test('writing from the Home turns the greeting into the letter', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  await scrollToProgress(page, 0.92)
  const portrait = page.locator('[data-ritratto]').filter({ visible: true })
  await expect(portrait).toHaveAttribute('data-ritratto', 'ciao')
  // The mail app would open: only the click matters here.
  await page.evaluate(() => {
    document.addEventListener('click', (event) => {
      event.preventDefault()
    })
  })
  await page.locator('a[href^="mailto:"]').first().click()
  await expect(portrait).toHaveAttribute('data-ritratto', 'posta')
})

test('the 404 page’s portrait stands on its bottom edge, with the 404 gesture', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  const strips = recordStrips(page)
  await page.goto('/non-esiste')
  const portrait = page.locator('[data-ritratto]').filter({ visible: true })
  await expect(portrait).toHaveAttribute('data-ritratto', '404')
  const box = await portrait.boundingBox()
  expect(box && Math.round(box.y + box.height)).toBe(VIEWPORT.height)
  await page.waitForLoadState('networkidle')
  expect(strips).toEqual(['404'])
})

test('a project’s portrait stands on its main figure, then changes gesture with the chapter', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/lavori/leco')
  await expect(findBlock(page)).toBeVisible()
  await expect(
    page.locator('#apertura [data-ritratto]').filter({ visible: true }),
  ).toHaveAttribute('data-ritratto', 'numeri')
  // The frame's own, outside the chapters.
  const portrait = page.locator('[data-ritratto]:not(section [data-ritratto])')
  await expect(portrait).toHaveCount(0)
  for (const [progress, gesture] of [
    [0.25, '404'],
    [0.42, 'scrive'],
    [0.58, 'lavora'],
    [0.75, 'errore'],
    [0.92, 'indica'],
  ] as const) {
    await scrollToProgress(page, progress)
    await expect(portrait).toHaveAttribute('data-ritratto', gesture)
  }
})

test('the Percorso’s portrait opens on the map and closes pointing on', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/percorso')
  await expect(findBlock(page)).toBeVisible()
  const portrait = page.locator('[data-ritratto]').filter({ visible: true })
  await expect(portrait).toHaveAttribute('data-ritratto', 'mappa')
  await scrollToProgress(page, 0.25)
  await expect(portrait).toHaveAttribute('data-ritratto', 'lavora')
  await scrollToProgress(page, 0.97)
  await expect(portrait).toHaveAttribute('data-ritratto', 'indica')
})

test('at 1440×900 in Italian every Stage portrait keeps its board height', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  const remPx = 16
  for (const [path, heights] of [
    ['/', [18, 21, 13, 18, 15.5, 26]],
    ['/percorso', [16, 17, 17, 18, 17, 22]],
    ['/lavori/sdk', [undefined, 11, 11, 11, 11, 15]],
  ] as const) {
    await page.goto(path)
    await expect(page.locator('section[data-active="true"]')).toBeAttached()
    // Its gesture takes three seconds a chapter, and moves no edge.
    await page.addStyleTag({
      content: '.ritratto { animation: none !important }',
    })
    const sections = page.locator('section[id]')
    const count = await sections.count()
    for (let index = 0; index < count; index += 1) {
      const height = heights[Math.min(index, heights.length - 1)]
      if (height === undefined) {
        continue
      }
      await scrollToProgress(page, (index + 0.5) / count)
      const portrait = page.locator(
        '[data-ritratto]:not(section [data-ritratto])',
      )
      await expect(portrait).toBeVisible()
      // It takes its height once the words above it have arrived.
      await waitForEntrances(page)
      await expect
        .poll(async () => (await portrait.boundingBox())?.height, {
          message: `${path} chapter ${String(index)}`,
        })
        .toBe(height * remPx)
    }
  }
})

test('the Lavori’s portrait points by the count, its strip asked for only there', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  const strips = recordStrips(page)
  await page.goto('/lavori')
  await expect(page.locator('[data-ritratto]:visible')).toHaveAttribute(
    'data-ritratto',
    'indica',
  )
  await page.waitForLoadState('networkidle')
  expect(strips).toEqual(['indica'])
})

test('the Notes’ portrait writes on the list’s row', async ({ page }) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/note')
  await expect(page.locator('[data-ritratto]:visible')).toHaveAttribute(
    'data-ritratto',
    'scrive',
  )
})
