import { execFileSync } from 'node:child_process'

import { expect, type Page, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'
import { openMockupFrame } from './visual/mockup-page'
import { expectToOverlayMockup } from './visual/page-fidelity'

const VIEWPORT = { width: 1440, height: 900 }

/**
 * The header is the shared one, not this mockup's (resolution 1), and it
 * stays on screen; its own specs check it.
 */
const HEADER_MASK = { left: 0, top: 0, width: 1440, height: 88 }

test.beforeAll(() => {
  execFileSync('bunx', ['convex', 'run', 'seed:publishSeedNote'], {
    stdio: 'pipe',
  })
})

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
  { name: 'middle', heading: '3 · Regole perse a contesto pieno', active: 3 },
  // The end state is the foot of the page, where the last entry is marked
  // (PLAN stories 21 and 46). The mockup's script would stop two entries
  // short, so its marker is set like the live one and compared, not masked.
  { name: 'end', heading: 'Nessuna review è perfetta', active: 7 },
]

/** What the page reads from data rather than from the mockup. */
async function readLiveFacts(page: Page) {
  const meta = page.getByRole('article').locator('> *').first()
  const [date, , time] = await meta.locator('> *').allInnerTexts()
  const read = await page.getByRole('progressbar').getAttribute('aria-valuenow')
  const banner = await page.getByRole('banner').boundingBox()
  return {
    date: date ?? '',
    time: time ?? '',
    read: Number(read),
    header: banner?.height ?? 0,
  }
}

/**
 * The differences from mockup Nota: one line height (resolution 11); "360" in
 * words (ADR 0004); no file path and no link to an unpublished note
 * (resolution 12, decided); no translation published by the seed; the date and
 * reading time of the note as published. The bar and the active entry, which
 * the mockup's script draws, are set as its rule would.
 */
function writeNoteDifferences(
  facts: { date: string; time: string; read: number; header: number },
  active: number,
  scrolled: number,
) {
  return async (mockup: Page) => {
    await mockup.evaluate(
      ({ date, time, read, header, entry }) => {
        const one = (selector: string) => {
          const found = document.querySelector<HTMLElement>(selector)
          if (found === null) {
            throw new Error(`the mockup has no ${selector}`)
          }
          return found
        }
        one('.has-cursor').style.lineHeight = '1.5'
        // Under the header that stays, the contents column stops below it.
        one('nav.toc').style.top = `${String(header)}px`
        one('article footer').remove()
        const meta = one('article > span')
        meta.children[0]?.replaceChildren(date)
        meta.children[2]?.replaceChildren(time)
        Array.from(meta.children)
          .slice(5)
          .forEach((extra) => {
            extra.remove()
          })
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
    // Without its footer the mockup is too short to scroll as far as ours.
    await mockup.evaluate(() => {
      document.body.style.paddingBottom = '100vh'
    })
    await mockup.evaluate((top) => {
      window.scrollTo(0, top)
    }, scrolled)
  }
}

/** The site footer stays (decided); the mockup draws none. */
async function readFooterMask(page: Page) {
  const box = await page.getByRole('contentinfo').boundingBox()
  const top = Math.min(Math.floor(box?.y ?? VIEWPORT.height), VIEWPORT.height)
  return { left: 0, top, width: VIEWPORT.width, height: VIEWPORT.height - top }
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
      masks: [HEADER_MASK, await readFooterMask(page)],
    })
  })
}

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
    tidy(await texts(mockup, 'article p, article > div')).map((words) =>
      words.replace('a 360 gradi', 'a trecentosessanta gradi'),
    ),
  )
  expect(
    tidy(await page.locator('.astryx-outline-item').allInnerTexts()),
  ).toEqual(tidy(await texts(mockup, '[data-toc]')))
  await expect(page.getByRole('link', { name: /Tutte le note/ })).toBeVisible()
  await expect(page.getByText('In questa nota', { exact: true })).toBeVisible()
})
