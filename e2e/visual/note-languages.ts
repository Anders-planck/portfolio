import type { Page } from '@playwright/test'

/** The languages a published note is also in, as its meta line shows them. */
export async function readNoteLanguages(page: Page) {
  const line = page.getByRole('article').locator('> *').first().locator('> *')
  const languages = line.nth(6)
  const links = languages.getByRole('link')
  const codes = await links.allInnerTexts()
  // Each code's room for a finger sets where the next one starts.
  const boxes = await links.evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element)
      return {
        boxSizing: style.boxSizing,
        display: style.display,
        minWidth: style.minWidth,
        marginLeft: style.marginLeft,
        marginRight: style.marginRight,
        paddingLeft: style.paddingLeft,
        paddingRight: style.paddingRight,
        textAlign: style.textAlign,
      }
    }),
  )
  const words = (await languages.innerText()).split(' ')
  return { lead: words.slice(0, -codes.length).join(' '), codes, boxes }
}

/**
 * The mockups draw "disponibile anche in EN" by hand; the seed publishes the
 * note in every language, so the line lists them as the live one does, each
 * with the live code's horizontal room.
 */
export async function writeNoteLanguages(
  mockup: Page,
  languages: Awaited<ReturnType<typeof readNoteLanguages>>,
) {
  await mockup.evaluate(({ lead, codes, boxes }) => {
    const line = document.querySelector('article > span > :last-child')
    const link = line?.querySelector('a')
    if (line == null || link == null) {
      throw new Error('the mockup has no language line')
    }
    line.replaceChildren(
      lead,
      ...codes.flatMap((code, index) => {
        const copy = link.cloneNode()
        if (!(copy instanceof HTMLElement)) {
          throw new Error('the mockup language is an element')
        }
        Object.assign(copy.style, boxes[index])
        copy.textContent = code
        return [' ', copy]
      }),
    )
  }, languages)
}
