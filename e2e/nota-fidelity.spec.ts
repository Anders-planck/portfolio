import { expect, type Page, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { waitForEntrances } from './stillness.fixture'
import { openMockupFrame } from './visual/mockup-page'
import { readNoteLanguages, writeNoteLanguages } from './visual/note-languages'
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

/** Scrolls so that a heading sits 100px from the top; `null` stays there. */
function scrollToHeading(page: Page, name: string | null) {
  return name === null
    ? Promise.resolve()
    : page.getByRole('heading', { name }).evaluate((heading) => {
        window.scrollBy(0, heading.getBoundingClientRect().top - 100)
      })
}

const STATES = [
  { name: 'top', heading: null, active: 0 },
  {
    name: 'middle',
    heading: '3 · Regole perse a contesto pieno',
    active: 3,
  },
  // The end state is the foot of the page, where the last entry is marked
  // (PLAN stories 21 and 46). The mockup's script would stop two entries
  // short, so its marker is set like the live one and compared, not masked.
  {
    name: 'end',
    heading: 'Nessuna review è perfetta',
    active: 7,
  },
]

/** What the page reads from data rather than from the mockup. */
async function readLiveFacts(page: Page) {
  const meta = page.getByRole('article').locator('> *').first()
  const [date, , time] = await meta.locator('> *').allInnerTexts()
  const read = await page.getByRole('progressbar').getAttribute('aria-valuenow')
  return {
    date: date ?? '',
    time: time ?? '',
    read: Number(read),
    languages: await readNoteLanguages(page),
  }
}

/**
 * The differences from mockup Nota: "360" in words (ADR 0004); every language
 * the seed publishes the note in; the date and reading time of the note as published.
 * The bar and the active entry, which the mockup's script draws, are set as its
 * rule would.
 */
function writeNoteDifferences(
  facts: Awaited<ReturnType<typeof readLiveFacts>>,
  active: number,
  scrolled: number,
) {
  return async (mockup: Page) => {
    await mockup.evaluate(
      ({ date, time, read, entry }) => {
        const one = (selector: string) => {
          const found = document.querySelector<HTMLElement>(selector)
          if (found === null) {
            throw new Error(`the mockup has no ${selector}`)
          }
          return found
        }
        const meta = one('article > span')
        meta.children[0]?.replaceChildren(date)
        meta.children[2]?.replaceChildren(time)
        const paragraph = one('#perche + p')
        paragraph.textContent = paragraph.textContent.replace(
          '360',
          'trecentosessanta',
        )
        document.querySelectorAll('[data-toc]').forEach((link, index) => {
          link.setAttribute('data-active', String(index === entry))
        })
        one('[data-progress]').style.width = `${String(read)}%`
      },
      { ...facts, entry: active },
    )
    await writeNoteLanguages(mockup, facts.languages)
    // The live page goes on under the note with the site footer (masked); the
    // board ends with the note, so it gets the room to scroll as far as ours.
    await mockup.evaluate(() => {
      document.body.style.paddingBottom = '100vh'
    })
    await mockup.evaluate((top) => {
      window.scrollTo(0, top)
    }, scrolled)
  }
}

for (const state of STATES) {
  test(`Nota (${state.name}) overlays its mockup`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize(VIEWPORT)
    await page.goto('/note/review-agenti')
    await waitForEntrances(page)
    await scrollToHeading(page, state.heading)
    const scrolled = await page.evaluate(() => window.scrollY)
    await expect(
      page.locator('.astryx-outline-item').nth(state.active),
    ).toHaveAttribute('data-active', 'active')
    await expectToOverlayMockup({
      page,
      browser,
      label: `nota-${state.name}`,
      mockup: {
        name: 'Nota',
        prepare: writeNoteDifferences(
          await readLiveFacts(page),
          state.active,
          scrolled,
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

// NotaGrande is drawn as tall as the whole note at 2560 (block 9).
test('Nota on a large screen overlays NotaGrande', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: LARGE_VIEWPORT.width, height: 2565 })
  await page.goto('/note/review-agenti')
  await waitForEntrances(page)
  // The whole note is on screen: two headings stand above the reading line
  // (30% of the way down), so the live rule marks the second entry.
  const active = 1
  await expect(
    page.locator('.astryx-outline-item').nth(active),
  ).toHaveAttribute('data-active', 'active')
  await expectToOverlayMockup({
    page,
    browser,
    label: 'nota-grande',
    mockup: {
      name: 'NotaGrande',
      prepare: writeNoteDifferences(await readLiveFacts(page), active, 0),
    },
    masks: [
      await readHeaderMask(page),
      await readFooterMask(page),
      ...(await readPortraitMasks(page)),
    ],
  })
})

test('Nota says the mockup’s words, but for the listed differences', async ({
  page,
  context,
}) => {
  await page.goto('/note/review-agenti')
  const mockup = await context.newPage()
  await openMockupFrame(mockup, 'Nota', 0)
  const texts = (frame: Page, selector: string) =>
    frame.locator(selector).allInnerTexts()
  const tidy = (words: string[]) => words.map((word) => word.trim())
  const article = page.getByRole('article')
  expect(tidy(await article.locator('h1, h2').allInnerTexts())).toEqual(
    tidy(await texts(mockup, 'article h1, article h2, article aside strong'))
      // The case sits before the last section in both.
      .map((word) => word),
  )
  expect(tidy(await article.locator('p').allInnerTexts())).toEqual(
    tidy(await texts(mockup, 'article p, article > div:not(:last-child)')).map(
      (words) => words.replace('a 360 gradi', 'a trecentosessanta gradi'),
    ),
  )
  const ending = 'article > div:last-child'
  expect(
    tidy(await texts(mockup, `${ending} strong, ${ending} span, ${ending} a`)),
  ).toEqual([
    'Tu come lo fai?',
    'Se lavori in un altro modo, raccontamelo.',
    'Scrivimi\nAltre note',
    'Scrivimi',
    'Altre note',
  ])
  expect(
    tidy(await page.locator('.astryx-outline-item').allInnerTexts()),
  ).toEqual(tidy(await texts(mockup, '[data-toc]')))
  await expect(page.getByRole('link', { name: /Tutte le note/ })).toBeVisible()
  await expect(page.getByText('In questa nota', { exact: true })).toBeVisible()
})
