/** The families the theme editor offers, from Google Fonts or the system's. */
export const FONT_CHOICES = {
  text: [
    { family: 'Figtree', isGoogle: true },
    { family: 'Inter', isGoogle: true },
    { family: 'Space Grotesk', isGoogle: true },
  ],
  code: [
    { family: 'SF Mono', isGoogle: false },
    { family: 'JetBrains Mono', isGoogle: true },
  ],
} as const

const GOOGLE_FAMILIES = new Set<string>(
  [...FONT_CHOICES.text, ...FONT_CHOICES.code]
    .filter(({ isGoogle }) => isGoogle)
    .map(({ family }) => family),
)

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
