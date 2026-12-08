/** The WCAG AA contrast a project's colours must keep for body-size text. */
export const AA_CONTRAST = 4.5

type Rgb = [number, number, number]

/** The red, green and blue of a computed `rgb()` or `rgba()` colour, or null if it is not one. */
export function parseRgb(color: string): Rgb | null {
  const channels = color.match(/[\d.]+/g)
  if (channels === null || channels.length < 3 || !color.startsWith('rgb')) {
    return null
  }
  const [red = 0, green = 0, blue = 0] = channels.map(Number)
  return [red, green, blue]
}

function luminance([red, green, blue]: Rgb): number {
  const [lr = 0, lg = 0, lb = 0] = [red, green, blue].map((channel) => {
    const unit = channel / 255
    return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

/** The WCAG contrast ratio of two computed colours, or null when either could not be read. */
export function contrastRatio(front: string, back: string): number | null {
  const frontRgb = parseRgb(front)
  const backRgb = parseRgb(back)
  if (frontRgb === null || backRgb === null) {
    return null
  }
  const [lighter = 0, darker = 0] = [
    luminance(frontRgb),
    luminance(backRgb),
  ].sort((first, second) => second - first)
  return (lighter + 0.05) / (darker + 0.05)
}
