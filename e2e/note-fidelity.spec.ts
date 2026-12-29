import { expect, type Page, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { waitForEntrances } from './stillness.fixture'
import { openMockupFrame } from './visual/mockup-page'
import { readLiveFacts, writeNoteDifferences } from './visual/note-differences'
import {
  expectToOverlayMockup,
  HEADER_MASK,
  LARGE_VIEWPORT,
  readFooterMask,
  readHeaderMask,
  readPortraitMasks,
  VIEWPORT,
} from './visual/page-fidelity'

test.beforeAll(publishSeedNote)

function writeDesktopDifferences(
  facts: Parameters<typeof writeNoteDifferences>[0],
  isFiltered: boolean,
) {
  return async (mockup: Page) => {
    await writeNoteDifferences(facts, isFiltered)(mockup)
  }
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
        prepare: writeDesktopDifferences(
          await readLiveFacts(page),
          state.chip !== undefined,
        ),
      },
      masks: [
        HEADER_MASK,
        await readFooterMask(page),
        ...(await readPortraitMasks(page)),
      ],
    })
  })
}

// The list grows with the page and stays centred in its column (block 9).
test('Note on a large screen overlays NoteGrande', async ({
  page,
  browser,
}) => {
  await page.setViewportSize(LARGE_VIEWPORT)
  await page.goto('/note')
  await waitForEntrances(page)
  await expectToOverlayMockup({
    page,
    browser,
    label: 'note-grande',
    mockup: {
      name: 'NoteGrande',
      prepare: writeDesktopDifferences(await readLiveFacts(page), false),
    },
    masks: [
      await readHeaderMask(page),
      await readFooterMask(page),
      ...(await readPortraitMasks(page)),
    ],
  })
})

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
