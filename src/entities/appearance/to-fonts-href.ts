/** The families Google Fonts serves; any other family is the system's. */
const GOOGLE_FAMILIES = new Set([
  'Figtree',
  'Inter',
  'Space Grotesk',
  'JetBrains Mono',
])

const WEIGHTS = '400;500;600;700'

/**
 * The Google Fonts stylesheet for the families the theme chose, or none when
 * they are all the system's: Astryx does not load fonts, the site does
 * (cms-tema), with `display=swap` so text shows at once.
 */
export function toFontsHref(fonts: {
  heading: string
  body: string
  code: string
}): string | undefined {
  const families = [
    ...new Set(
      [fonts.heading, fonts.body, fonts.code].filter((family) =>
        GOOGLE_FAMILIES.has(family),
      ),
    ),
  ]
  if (families.length === 0) {
    return undefined
  }
  const query = families
    .map((family) => `family=${family.replaceAll(' ', '+')}:wght@${WEIGHTS}`)
    .join('&')
  return `https://fonts.googleapis.com/css2?${query}&display=swap`
}
