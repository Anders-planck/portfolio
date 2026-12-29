import { expect, type Locator, type Page, test } from '@playwright/test'

import { MESSAGES_DE } from '../src/shared/i18n/messages-de'
import { MESSAGES_EN } from '../src/shared/i18n/messages-en'
import { MESSAGES_FR } from '../src/shared/i18n/messages-fr'
import { publishSeedNote } from './note-seed.fixture'
import { withoutTranslation } from './test-translation.fixture'
import { FREEZE_MOTION_CSS } from './visual/mockup-page'

// The seed translates every page: each test takes away the translation it
// needs and brings it back, so they run in order (`playwright.config.ts`).
test.describe.configure({ mode: 'default' })

test.beforeAll(publishSeedNote)

// Over the immersive stage the «not translated» notice is one line at the
// top right: the page's path keeps its place on the left, and the scene
// sits exactly where it sits without the notice.
const HOME = { collection: 'page', key: 'home' }
const SDK = { collection: 'project', key: 'sdk' }
const NOTE = { collection: 'note', key: 'seed-review-agenti' }
const DESKTOP = { width: 1440, height: 900 }
const LOWEST_IMMERSIVE = { width: 1366, height: 640 }
const SHORT_WINDOWS = [LOWEST_IMMERSIVE, { width: 1280, height: 720 }]
const MIN_GAP_TO_BLOCK_PX = 8

function toNoticeTitle(
  { translationFallback }: typeof MESSAGES_EN,
  shownLocale: 'it' | 'en',
) {
  return translationFallback.title(translationFallback.languages[shownLocale])
}

/** The notice in each language: English falls back to Italian, the others to English. */
const NOTICE_TITLES = {
  en: toNoticeTitle(MESSAGES_EN, 'it'),
  fr: toNoticeTitle(MESSAGES_FR, 'en'),
  de: toNoticeTitle(MESSAGES_DE, 'en'),
}
const NOTICE_TITLE = NOTICE_TITLES.en
const NOTICE_DESCRIPTION = MESSAGES_EN.translationFallback.description

async function openAtTop(page: Page, path: string, viewport = DESKTOP) {
  await page.setViewportSize(viewport)
  await page.goto(path)
  await expect(page.locator('[data-driven]').first()).toBeAttached()
  await page.addStyleTag({ content: FREEZE_MOTION_CSS })
  await page.evaluate(() => document.fonts.ready)
}

/** The notice's painted box: the Banner that carries the title. */
function findNotice(page: Page, title = NOTICE_TITLE): Locator {
  return page.getByText(title).locator('xpath=ancestor::*[@data-status][1]')
}

/** The boxes of the path's words («Work / SDK e-receipts 02 / 09»). */
function readPathBoxes(page: Page) {
  return page.getByRole('navigation', { name: 'Breadcrumb' }).evaluate((path) =>
    Array.from(path.querySelectorAll('*'))
      .filter((part) => part.childElementCount === 0)
      .map((part) => part.getBoundingClientRect().toJSON() as DOMRect),
  )
}

function readActiveTitleTop(page: Page) {
  return page
    .locator('section[data-active="true"]')
    .getByRole('heading')
    .first()
    .evaluate((title) => title.getBoundingClientRect().top)
}

function isApart(word: DOMRect, notice: DOMRect) {
  return (
    word.right <= notice.left ||
    word.left >= notice.right ||
    word.bottom <= notice.top ||
    word.top >= notice.bottom
  )
}

test('at 1440×900 the notice keeps clear of the project path', async ({
  page,
}) => {
  await withoutTranslation(SDK, 'en', async () => {
    await openAtTop(page, '/en/lavori/sdk')
    const notice = await findNotice(page).evaluate(
      (banner) => banner.getBoundingClientRect().toJSON() as DOMRect,
    )
    const pathBoxes = await readPathBoxes(page)
    expect(pathBoxes.length).toBeGreaterThan(0)
    for (const word of pathBoxes) {
      expect(isApart(word, notice), JSON.stringify({ word, notice })).toBe(true)
    }
  })
})

test('at 1440×900 the notice leaves the title where it is in Italian', async ({
  page,
}) => {
  await withoutTranslation(SDK, 'en', async () => {
    await openAtTop(page, '/lavori/sdk')
    const italian = await readActiveTitleTop(page)
    await openAtTop(page, '/en/lavori/sdk')
    await expect(page.getByText(NOTICE_TITLE)).toBeVisible()
    expect(await readActiveTitleTop(page)).toBe(italian)
  })
})

test('at 1366×640 the notice keeps 8px above the German Home Block', async ({
  page,
}) => {
  await withoutTranslation(HOME, 'de', async () => {
    await openAtTop(page, '/de', LOWEST_IMMERSIVE)
    const noticeBottom = await findNotice(page, NOTICE_TITLES.de).evaluate(
      (banner) => banner.getBoundingClientRect().bottom,
    )
    const faceTops = await page
      .locator('[data-block] *')
      .evaluateAll((parts) =>
        parts
          .filter(
            (part) =>
              getComputedStyle(part).backgroundColor !== 'rgba(0, 0, 0, 0)' &&
              part.checkVisibility({ opacityProperty: true }),
          )
          .map((part) => part.getBoundingClientRect().top),
      )
    expect(faceTops.length).toBeGreaterThan(0)
    expect(Math.min(...faceTops) - noticeBottom).toBeGreaterThanOrEqual(
      MIN_GAP_TO_BLOCK_PX,
    )
  })
})

test('at 1440×900 the notice still reads its second sentence, unseen', async ({
  page,
}) => {
  await withoutTranslation(SDK, 'en', async () => {
    await openAtTop(page, '/en/lavori/sdk')
    expect(await findNotice(page).ariaSnapshot()).toContain(NOTICE_DESCRIPTION)
    const description = await page
      .getByText(NOTICE_DESCRIPTION)
      .evaluate((sentence) => sentence.getBoundingClientRect())
    // Read out but not painted: a one-pixel box.
    expect(description.width * description.height).toBeLessThanOrEqual(1)
  })
})

// The header once covered the notice's upper half: what is painted at its
// top, centre and bottom must be the notice itself.
for (const viewport of SHORT_WINDOWS) {
  for (const locale of ['en', 'fr', 'de'] as const) {
    test(`/${locale} at ${String(viewport.width)}×${String(viewport.height)}: nothing covers the notice`, async ({
      page,
    }) => {
      await withoutTranslation(HOME, locale, async () => {
        await openAtTop(page, `/${locale}`, viewport)
        const covered = await findNotice(page, NOTICE_TITLES[locale]).evaluate(
          (notice) => {
            const box = notice.getBoundingClientRect()
            const centreX = box.left + box.width / 2
            return [
              box.top + 1,
              box.top + box.height / 2,
              box.bottom - 1,
            ].filter((pointY) => {
              const painted = document.elementFromPoint(centreX, pointY)
              return painted === null || !notice.contains(painted)
            })
          },
        )
        expect(covered).toEqual([])
      })
    })
  }
}

test('on a note, which has no stage, the notice keeps both sentences', async ({
  page,
}) => {
  await withoutTranslation(NOTE, 'en', async () => {
    await page.setViewportSize(DESKTOP)
    await page.goto('/en/note/review-agenti')
    await expect(page.getByText(NOTICE_TITLE)).toBeVisible()
    const description = await page
      .getByText(NOTICE_DESCRIPTION)
      .evaluate((sentence) => sentence.getBoundingClientRect())
    expect(description.width * description.height).toBeGreaterThan(1)
  })
})
