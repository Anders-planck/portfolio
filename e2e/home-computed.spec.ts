import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { scrollToProgress } from './visual/home-frame'

/**
 * Computed values the mockup sets and a screenshot cannot tell apart:
 * the header nav's weight and colour (Lavori is the emphasised item on Home,
 * the current item elsewhere), the dial label's weight, and the year on the
 * Block's faces (opacity 0 outside the gallery chapter, 0.8 on a slab).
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
      .filter(
        (element) =>
          element.children.length === 0 && /^\d{4}$/.test(element.textContent),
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
