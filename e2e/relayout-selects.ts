import type { Page } from '@playwright/test'

/**
 * A native select laid out before Figtree arrived keeps the fallback font's
 * baseline, 1px above where the same select paints once laid out again. Its
 * CSS and values are untouched.
 */
export async function relayoutSelects(mockup: Page) {
  await mockup.locator('select').evaluateAll((selects: HTMLSelectElement[]) => {
    for (const select of selects) {
      select.style.display = 'none'
      select.getBoundingClientRect()
      select.style.display = ''
    }
  })
}
