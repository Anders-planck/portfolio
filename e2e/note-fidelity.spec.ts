import { expect, type Page, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { waitForEntrances } from './stillness.fixture'
import { applyThemeLineHeight } from './visual/mockup-differences'
import { openMockupFrame } from './visual/mockup-page'
import {
  expectToOverlayMockup,
  HEADER_MASK,
  VIEWPORT,
} from './visual/page-fidelity'

test.beforeAll(publishSeedNote)

/** What the page reads from data rather than from the mockup. */
async function readLiveFacts(page: Page) {
  const row = page.getByRole('main').getByRole('listitem').first()
  const date = await row.locator('> *').first().innerText()
  const meta = await row.getByText(/ · \d+ min$/).innerText()
  return { date, meta }
}

/**
 * The differences from mockup Note: only published notes and their counts
 * (resolution 12), one line height (resolution 11), no design footnote, and the
 * date and reading time of the note as published.
 */
function writeNoteDifferences(
  facts: { date: string; meta: string },
  isFiltered: boolean,
) {
  return async (mockup: Page) => {
    await applyThemeLineHeight(mockup)
    await mockup.evaluate(
      ({ date, meta, filtered }) => {
        const one = (selector: string) => {
          const found = document.querySelector<HTMLElement>(selector)
          if (found === null) {
            throw new Error(`the mockup has no ${selector}`)
          }
          return found
        }
        document
          .querySelectorAll(
            'ol > li ~ li, ol + p, [role="group"] button:nth-child(n + 3)',
          )
          .forEach((extra) => {
            extra.remove()
          })
        const all = one('[role="group"] button:nth-child(1)')
        const ai = one('[role="group"] button:nth-child(2)')
        all.textContent = 'Tutte · 1'
        ai.textContent = 'AI · 1'
        if (filtered) {
          const selected = all.style.cssText
          all.style.cssText = ai.style.cssText
          ai.style.cssText = selected
        }
        one('ol > li > :first-child').textContent = date
        one('ol > li > :last-child > :last-child').textContent = meta
      },
      { date: facts.date, meta: facts.meta, filtered: isFiltered },
    )
  }
}

/** The site footer stays (decided); the mockup draws none. */
async function readFooterMask(page: Page) {
  const box = await page.getByRole('contentinfo').boundingBox()
  const top = Math.min(Math.floor(box?.y ?? VIEWPORT.height), VIEWPORT.height)
  return { left: 0, top, width: VIEWPORT.width, height: VIEWPORT.height - top }
}

for (const state of [
  { name: 'default', chip: undefined },
  { name: 'filtered', chip: /^AI · / },
]) {
  test(`Note (${state.name}) overlays its mockup`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize(VIEWPORT)
    await page.goto('/note')
    await waitForEntrances(page)
    if (state.chip !== undefined) {
      const chip = page.getByRole('radio', { name: state.chip })
      // Clicked from script: the pointer would leave its ring in the frame.
      await expect(async () => {
        await chip.evaluate((element: HTMLElement) => {
          element.click()
        })
        await expect(chip).toBeChecked({ timeout: 500 })
      }).toPass()
    }
    await expectToOverlayMockup({
      page,
      browser,
      label: `note-${state.name}`,
      mockup: {
        name: 'Note',
        prepare: writeNoteDifferences(
          await readLiveFacts(page),
          state.chip !== undefined,
        ),
      },
      masks: [HEADER_MASK, await readFooterMask(page)],
    })
  })
}

test('Note says the mockup’s words, but for the listed differences', async ({
  page,
  context,
}) => {
  await page.goto('/note')
  const mockup = await context.newPage()
  await openMockupFrame(mockup, 'Note', 0)
  const texts = (frame: Page, selector: string) =>
    frame.locator(selector).allInnerTexts()
  const main = page.getByRole('main')
  const [title] = await texts(mockup, 'main h1')
  const [intro] = await texts(mockup, 'main h1 + p')
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(title ?? '')
  await expect(
    main.getByRole('heading', { level: 1 }).locator('+ *'),
  ).toHaveText(intro ?? '')
  // The one published note: title, summary, state and topic as drawn.
  const [link] = await texts(mockup, 'ol > li:first-child a')
  const row = main.getByRole('listitem').first()
  expect(await row.getByRole('link').innerText()).toBe(link)
  await expect(row.getByText('Pubblicata', { exact: true })).toBeVisible()
  await expect(row.getByText(/^AI · \d+ min$/)).toBeVisible()
  await expect(row.getByText(/^\d{1,2} \p{L}{3} \d{4}$/u)).toBeVisible()
  await expect(main.getByRole('listitem')).toHaveCount(1)
  const [feed] = await texts(mockup, 'a[href="#rss"]')
  await expect(main.getByRole('link', { name: feed ?? '' })).toBeVisible()
  await expect(main.getByRole('radio')).toHaveText(['Tutte · 1', 'AI · 1'])
})
