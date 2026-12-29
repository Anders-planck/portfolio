import { expect, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'
import { readCoveredWords } from './visual/covered-words'
import { scrollToProgress } from './visual/home-frame'

/** Low windows, where a portrait at its board height would cover the text. */
const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 640 },
  { width: 1440, height: 780 },
] as const
const LOCALE_PREFIXES = ['', '/en', '/fr', '/de'] as const
const PATHS = ['/', '/percorso', '/lavori/sdk'] as const

for (const viewport of VIEWPORTS) {
  for (const path of PATHS) {
    test(`at ${String(viewport.width)}×${String(viewport.height)} the portrait of ${path} covers no words, in every language and chapter`, async ({
      page,
    }) => {
      test.slow()
      await page.setViewportSize(viewport)
      for (const prefix of LOCALE_PREFIXES) {
        await page.goto(path === '/' && prefix !== '' ? prefix : prefix + path)
        await expect(page.locator('section[data-active="true"]')).toBeAttached()
        // Its gesture takes three seconds a chapter, and moves no edge.
        await page.addStyleTag({
          content: '.ritratto { animation: none !important }',
        })
        const sections = page.locator('section[id]')
        const count = await sections.count()
        for (let index = 0; index < count; index += 1) {
          await scrollToProgress(page, (index + 0.5) / count)
          await expect(sections.nth(index)).toHaveAttribute(
            'data-active',
            'true',
          )
          await waitForEntrances(page)
          await expect
            .poll(() => readCoveredWords(page), {
              message: `${prefix + path} chapter ${String(index)}`,
            })
            .toEqual([])
        }
      }
    })
  }
}
