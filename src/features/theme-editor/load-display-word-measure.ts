import { portfolioTheme } from '../../themes/portfolio/portfolioTheme'
import type { MeasureWordEm } from './phone-title-fit'

/** A size large enough that the canvas keeps the fractions of an em. */
const MEASURE_PX = 100
const EM = /^(-?\d*\.?\d+)em$/

/** The weight and tracking the site's theme gives its 5xl titles (`display-1`). */
function readDisplayFace() {
  const weight = portfolioTheme.tokens['--text-display-1-weight']
  const tracking =
    portfolioTheme.components?.heading?.['type:display-1']?.letterSpacing
  const trackingEm =
    typeof tracking === 'string' ? EM.exec(tracking)?.[1] : undefined
  if (weight === undefined || trackingEm === undefined) {
    throw new Error(`The site's display-1 has no weight or em tracking`)
  }
  return { weight, trackingEm: Number(trackingEm) }
}

/**
 * Measures words as the site draws its 5xl titles in `family`, once the face
 * is loaded: canvas `measureText`, with the theme's weight and tracking.
 */
export async function loadDisplayWordMeasure(
  family: string,
): Promise<MeasureWordEm> {
  const { weight, trackingEm } = readDisplayFace()
  const font = `${weight} ${String(MEASURE_PX)}px "${family}"`
  await document.fonts.load(font)
  const context = document.createElement('canvas').getContext('2d')
  if (context === null) {
    throw new Error('No 2D canvas to measure the titles with')
  }
  context.font = font
  context.letterSpacing = `${String(trackingEm * MEASURE_PX)}px`
  return (word) => context.measureText(word).width / MEASURE_PX
}
