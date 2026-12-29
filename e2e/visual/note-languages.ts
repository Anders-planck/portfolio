import type { Page } from '@playwright/test'

/** The languages a published note is also in, as its meta line shows them. */
export async function readNoteLanguages(page: Page) {
  const line = page.getByRole('article').locator('> *').first().locator('> *')
  const languages = line.nth(6)
  const codes = await languages.getByRole('link').allInnerTexts()
  const words = (await languages.innerText()).split(' ')
  return { lead: words.slice(0, -codes.length).join(' '), codes }
}

/**
 * The mockups draw "disponibile anche in EN" by hand; the seed publishes the
 * note in every language, so the line lists them as the live one does.
 */
export async function writeNoteLanguages(
  mockup: Page,
  languages: { lead: string; codes: string[] },
) {
  await mockup.evaluate(({ lead, codes }) => {
    const line = document.querySelector('article > span > :last-child')
    const link = line?.querySelector('a')
    if (line == null || link == null) {
      throw new Error('the mockup has no language line')
    }
    line.replaceChildren(
      lead,
      ...codes.flatMap((code) => {
        const copy = link.cloneNode()
        copy.textContent = code
        return [' ', copy]
      }),
    )
  }, languages)
}
