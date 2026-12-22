import type { Page } from '@playwright/test'

/** The published row's date and topic line, which the boards draw by hand. */
export async function readLiveFacts(page: Page) {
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
export function writeNoteDifferences(
  facts: { date: string; meta: string },
  isFiltered: boolean,
) {
  return async (mockup: Page) => {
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
