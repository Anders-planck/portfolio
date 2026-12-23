import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { scrollToProgress } from './visual/home-frame'
import { openMockupFrame } from './visual/mockup-page'

/**
 * Computed values the mockup sets and a screenshot cannot tell apart:
 * the header nav's weight and colour (Lavori is the emphasised item on Home,
 * the current item elsewhere), the dial label's weight, and the year on the
 * Block's faces (opacity 0 outside the gallery chapter, 0.8 on a slab), and
 * every corner radius: a square corner is too few pixels for the overlay.
 */
const VIEWPORT = { width: 1440, height: 900 }
const PRIMARY = 'rgb(0, 0, 0)'
const SECONDARY = 'rgb(71, 71, 71)'

const CHAPTER_PROGRESSES = [
  { name: 'hero', progress: 0.07 },
  { name: 'discipline', progress: 0.24 },
  { name: 'lavori', progress: 0.43 },
  { name: 'ai', progress: 0.61 },
  { name: 'percorso', progress: 0.77 },
  { name: 'contatti', progress: 0.92 },
] as const

/** What each header link shows: the text's weight and colour, and its aria-current. */
function readHeaderLinks(page: Page) {
  return page
    .getByRole('banner')
    .getByRole('navigation')
    .first()
    .getByRole('link')
    .evaluateAll((links) =>
      links
        .filter((link) =>
          ['Lavori', 'Note', 'Percorso'].includes(link.textContent.trim()),
        )
        .map((link) => {
          const textElement =
            Array.from(link.querySelectorAll('*')).find(
              (element) => element.children.length === 0,
            ) ?? link
          const style = getComputedStyle(textElement)
          return {
            name: link.textContent.trim(),
            weight: style.fontWeight,
            color: style.color,
            isCurrent: link.getAttribute('aria-current') !== null,
          }
        }),
    )
}

test('on Home Lavori is the emphasised item, and none claims to be the page', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  expect(await readHeaderLinks(page)).toEqual([
    { name: 'Lavori', weight: '600', color: PRIMARY, isCurrent: false },
    { name: 'Note', weight: '400', color: SECONDARY, isCurrent: false },
    { name: 'Percorso', weight: '400', color: SECONDARY, isCurrent: false },
  ])
})

test('on a page with a current item that item is the emphasised one', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/percorso')
  expect(await readHeaderLinks(page)).toEqual([
    { name: 'Lavori', weight: '400', color: SECONDARY, isCurrent: false },
    { name: 'Note', weight: '400', color: SECONDARY, isCurrent: false },
    { name: 'Percorso', weight: '600', color: PRIMARY, isCurrent: true },
  ])
})

function readDialLabelWeight(page: Page) {
  return page.getByRole('group', { name: 'Capitolo' }).evaluate((group) => {
    const label = Array.from(group.querySelectorAll('*')).find(
      (element) =>
        element.children.length === 0 && / \/ \d+ · /.test(element.textContent),
    )
    return label === undefined ? '' : getComputedStyle(label).fontWeight
  })
}

function readYearOpacities(page: Page) {
  return page.evaluate(() =>
    Array.from(
      document.querySelectorAll('[role="group"][aria-label="Blocco"] *'),
    )
      // The slabs drawn for the arrival stay in the Block, not rendered.
      .filter(
        (element) =>
          element.children.length === 0 &&
          /^\d{4}$/.test(element.textContent) &&
          element.checkVisibility(),
      )
      .map((year) => getComputedStyle(year).opacity),
  )
}

test('the dial label is strong in every chapter, the year only on a slab', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  for (const chapter of CHAPTER_PROGRESSES) {
    await scrollToProgress(page, chapter.progress)
    await expect(page.locator('section[data-active="true"]')).toBeVisible()
    expect(await readDialLabelWeight(page), chapter.name).toBe('600')
    const expected = chapter.name === 'lavori' ? '0.8' : '0'
    expect(new Set(await readYearOpacities(page)), chapter.name).toEqual(
      new Set([expected]),
    )
  }
})

/** The corner radii found under a selector (each once). */
async function readRadii(page: Page, selector: string) {
  const radii = await page.locator(selector).evaluateAll((elements) =>
    elements
      .filter((element) => {
        const style = getComputedStyle(element)
        return (
          style.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
          element.getBoundingClientRect().width > 20
        )
      })
      .map((element) => getComputedStyle(element).borderTopLeftRadius),
  )
  return [...new Set(radii)]
}

/** Live selector against mockup selector, per part that has a corner. */
const ROUNDED_PARTS = {
  'faces, caps and slabs': ['[aria-label="Blocco"] *', '.face'],
  'language pill': [
    'role=banner >> role=button[name=/IT/]',
    'header a[aria-label^="Lingua"]',
  ],
  // The CV pill is in the header by resolution 1: shaped like the language one.
  'CV pill': [
    'role=banner >> role=link[name="CV · PDF"]',
    'header a[aria-label^="Lingua"]',
  ],
}

const HERO_ONLY_PARTS = {
  dial: ['[aria-label="Capitolo"]', '[aria-label="Ruota il blocco"]'],
  'dial buttons': ['[aria-label="Capitolo"] button', '.dial'],
  'pill buttons': [
    'section[data-active="true"] a',
    'a:has-text("Tutti i lavori")',
  ],
}

test('every corner radius is the mockup’s', async ({ page, browser }) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  const { baseURL } = test.info().project.use
  for (const chapter of CHAPTER_PROGRESSES) {
    await scrollToProgress(page, chapter.progress)
    await expect(page.locator('section[data-active="true"]')).toBeVisible()
    const context = await browser.newContext({
      viewport: VIEWPORT,
      ...(baseURL !== undefined && { baseURL }),
    })
    const mockupPage = await context.newPage()
    await openMockupFrame(mockupPage, 'Home', chapter.progress)
    const parts = {
      ...ROUNDED_PARTS,
      ...(chapter.name === 'hero' && HERO_ONLY_PARTS),
      ...(chapter.name === 'contatti' && {
        'mail button': [
          'section[data-active="true"] a[href^="mailto:"]',
          'a[href^="mailto:"]',
        ],
      }),
    }
    for (const [name, [live = '', mockup = '']] of Object.entries(parts)) {
      const expected = await readRadii(mockupPage, mockup)
      expect(expected, `${chapter.name}: ${name}`).not.toEqual([])
      await expect
        .poll(() => readRadii(page, live), {
          message: `${chapter.name}: ${name}`,
        })
        .toEqual(expected)
    }
    await context.close()
  }
})

test('the current item carries no fill, and a 404 emphasises none', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT)
  await page.goto('/percorso')
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Percorso' }),
  ).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.goto('/questa-pagina-non-esiste')
  expect(await readHeaderLinks(page)).toEqual([
    { name: 'Lavori', weight: '400', color: SECONDARY, isCurrent: false },
    { name: 'Note', weight: '400', color: SECONDARY, isCurrent: false },
    { name: 'Percorso', weight: '400', color: SECONDARY, isCurrent: false },
  ])
})
