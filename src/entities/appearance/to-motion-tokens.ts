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
export interface MotionTokenRow {
  token: string
  value: string
  use: string
}

const TOKENS = [
  ['--duration-fast', 'Cursore, passaggio del mouse'],
  ['--duration-medium', 'Dissolvenze, bottoni magnetici'],
  ['--duration-medium-max', 'Capitoli, titoli, blocco'],
  ['--duration-slow', 'Titoli di pagina, linea del percorso'],
  // The theme gives both curves the same value: one row, under both names.
  [
    '--ease-entrance',
    'Tutto ciò che entra o si sposta',
    '--ease-entrance / --ease-move',
  ],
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
  return TOKENS.map(([token, use, name = token]) => ({
    token: name,
    value: readToken(css, token),
    use,
  }))
}
