import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { waitForStillness } from './stillness.fixture'

/**
 * The Sito screens with the seeded content: with every panel open, down to
 * 320px and up to 1180px, names stay readable and nothing scrolls sideways.
 */

/** What scrolls sideways, is broken inside a word, or is cut away. */
function findCut(page: Page) {
  return page.evaluate(() => {
    const overflow =
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
    const found =
      overflow > 0 ? [`the page scrolls sideways by ${String(overflow)}px`] : []
    const cut = [...document.querySelectorAll<HTMLElement>('body *')].filter(
      (box) =>
        box.scrollWidth > box.clientWidth + 1 &&
        box.clientWidth > 1 &&
        box.offsetParent !== null &&
        // A field scrolls its own text, which is read by moving through it.
        !box.matches('input, textarea, select, .sr-only, .sr-only *') &&
        getComputedStyle(box).overflowX !== 'visible',
    )
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    )
    const range = document.createRange()
    const whole: string[] = []
    while (walker.nextNode()) {
      const node = walker.currentNode
      const text = node.textContent ?? ''
      if (cut.some((box) => box.contains(node))) {
        continue
      }
      whole.push(text)
      for (const word of text.matchAll(/\p{L}{2,}/gu)) {
        range.setStart(node, word.index)
        range.setEnd(node, word.index + word[0].length)
        if (range.getClientRects().length > 1) {
          found.push(`broken: ${word[0]}`)
        }
      }
    }
    // A row may cut a name that the same view shows whole somewhere else.
    for (const box of cut) {
      if (!whole.some((text) => text.includes(box.textContent))) {
        found.push(
          `cut at ${String(box.clientWidth)}px: ${box.textContent.slice(0, 40)}`,
        )
      }
    }
    return found
  })
}

for (const path of [
  '/cms/pagine',
  '/cms/scena',
  '/cms/animazioni',
  '/cms/tema',
  '/cms/navigazione',
]) {
  for (const width of [320, 390, 768, 1024, 1180, 1440]) {
    test(`${path} keeps its names at ${String(width)}px`, async ({
      ownerPage,
    }) => {
      await ownerPage.setViewportSize({ width, height: 900 })
      await ownerPage.goto(path)
      const rows = ownerPage.getByRole('main').getByRole('listitem')
      await expect(rows.getByRole('button').first()).toBeVisible()
      // Words are measured in the page's own font, not its fallback.
      await ownerPage.evaluate(() => document.fonts.ready)
      await waitForStillness(ownerPage)
      const problems: Record<string, string[]> = {}
      const closed = await findCut(ownerPage)
      if (closed.length > 0) {
        problems.closed = closed
      }
      const count = await rows.getByRole('button').count()
      for (let index = 0; index < count; index += 1) {
        const row = rows.getByRole('button').nth(index)
        if (!(await row.isVisible())) {
          continue
        }
        await row.click()
        if (await ownerPage.getByRole('button', { name: 'Chiudi' }).count()) {
          await waitForStillness(ownerPage)
          const found = await findCut(ownerPage)
          if (found.length > 0) {
            problems[`row ${String(index)}`] = found
          }
          await ownerPage.keyboard.press('Escape')
        }
      }
      expect(problems).toEqual({})
    })
  }
}
