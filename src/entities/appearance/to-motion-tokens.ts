import { defaultThemeSlug, themes } from '../../astryx-themes'
import type { Appearance } from './appearance'
import { toThemeCssFromAppearance } from './to-theme-css-from-appearance'

/** Only the motion tokens are read, so which theme params go along does not matter. */
const ANY_THEME: Appearance['theme'] = {
  basePx: 16,
  ratio: 1.25,
  fonts: { body: 'Figtree', heading: 'Figtree', code: 'ui-monospace' },
  radiusMultiplier: 1,
  mode: 'system',
}

/** One motion token the site's theme would carry, with where it is used. */
// A type, not an interface: the CMS Table takes rows shaped as Record<string, unknown>.
export interface MotionTokenRow {
  token: string
  value: string
  use: string
}

const TOKENS = [
  ['--duration-fast', 'cursore, hover'],
  ['--duration-medium', 'dissolvenze, magnetico'],
  ['--duration-medium-max', 'capitoli, titoli, blocco 3D'],
  ['--duration-slow', 'titoli della pagina, linea del percorso'],
  ['--ease-entrance', 'tutto ciò che entra o si sposta'],
] as const

/** The value `css` gives `token`. */
function readToken(css: string, token: string): string {
  const matches = [...css.matchAll(new RegExp(`\\s${token}: ([^;]+);`, 'g'))]
  return matches[0]?.[1] ?? ''
}

/**
 * The motion tokens for these params, read from the CSS the site would get
 * (ADR 0010) and not from a table here, so what the owner sees is what the
 * theme computes for this tempo and character.
 */
export function toMotionTokens(motion: Appearance['motion']): MotionTokenRow[] {
  const css = toThemeCssFromAppearance(themes[defaultThemeSlug], {
    theme: ANY_THEME,
    motion,
  })
  return TOKENS.map(([token, use]) => ({
    token,
    value: readToken(css, token),
    use,
  }))
}
