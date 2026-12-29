import { expect, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { PERCORSO_CHAPTERS } from './percorso-mockup.fixture'
import { scrollToProgress } from './visual/home-frame'
import { applyCopyDifferences } from './visual/mockup-differences'
import {
  expectToOverlayMockup,
  HEADER_MASK,
  LARGE_VIEWPORT,
  readHeaderMask,
  readPortraitMasks,
  VIEWPORT,
} from './visual/page-fidelity'

/**
 * Percorso against its mockup, chapter by chapter, at 1440×900. The mockup
 * says what the page says: only the listed differences are written into it
 * (`percorso-mockup.fixture.ts`).
 */
for (const [chapterIndex, chapter] of PERCORSO_CHAPTERS.entries()) {
  test(`Percorso at ${chapter.id} overlays its mockup`, async ({
    page,
    browser,
  }) => {
    const progress = (chapterIndex + 0.5) / PERCORSO_CHAPTERS.length
    await page.setViewportSize(VIEWPORT)
    await page.goto('/percorso')
    await expect(findBlock(page)).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await scrollToProgress(page, progress)
    await expect(page.locator(`#${chapter.id}`)).toHaveAttribute(
      'data-active',
      'true',
    )
    await expectToOverlayMockup({
      page,
      browser,
      label: `percorso-${chapter.id}`,
      mockup: {
        name: 'Percorso',
        progress,
        prepare: async (mockup) => {
          await applyCopyDifferences(
            mockup,
            await chapter.differences(page, mockup),
          )
        },
      },
      masks: [HEADER_MASK, ...(await readPortraitMasks(page))],
    })
  })
}

// The large screens (block 9): the board's second chapter, the header masked
// in rem (`large-screens-header.spec.ts` measures where it stands).
test('Percorso on a large screen overlays PercorsoGrande', async ({
  page,
  browser,
}) => {
  const chapterIndex = 1
  const chapter = PERCORSO_CHAPTERS[chapterIndex]
  if (chapter === undefined) {
    throw new Error('Percorso has no second chapter')
  }
  const progress = (chapterIndex + 0.5) / PERCORSO_CHAPTERS.length
  await page.setViewportSize(LARGE_VIEWPORT)
  await page.goto('/percorso')
  await expect(findBlock(page)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await scrollToProgress(page, progress)
  await expect(page.locator(`#${chapter.id}`)).toHaveAttribute(
    'data-active',
    'true',
  )
  await expectToOverlayMockup({
    page,
    browser,
    label: 'percorso-grande',
    mockup: {
      name: 'PercorsoGrande',
      progress,
      prepare: async (mockup) => {
        await applyCopyDifferences(
          mockup,
          await chapter.differences(page, mockup),
        )
      },
    },
    masks: [await readHeaderMask(page), ...(await readPortraitMasks(page))],
  })
})
