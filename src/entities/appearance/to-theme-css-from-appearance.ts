import {
  type DefinedTheme,
  defineTheme,
  generateThemeCSS,
} from '@astryxdesign/core/theme'

import type { Appearance } from './appearance'
import { toWideCursorDiameterPx } from './to-wide-cursor-diameter-px'

/**
 * The CSS that restyles `base` with the published params (ADR 0010), through
 * Astryx's own generators. Pure and deterministic.
 *
 * The base theme's built stylesheet stays linked; this CSS goes after it in
 * the same `astryx-theme` layer and the same `@scope`, so it wins by order.
 */
export function toThemeCssFromAppearance(
  base: DefinedTheme,
  appearance: Appearance,
): string {
  const { component } = generateThemeCSS(
    toThemeFromAppearance(base, appearance),
  )
  return escapeForStyleElement(
    `@layer astryx-theme {\n${component}\n}\n${toSiteVariablesCss(appearance)}`,
  )
}

/**
 * The site's own motion params as custom properties on the themed element
 * (not Astryx tokens): the cursor ring sizes, the card tilt and the delays of
 * heading lines and list rows. Every value
 * is a number Convex range-checked, so none can break out of the rule.
 */
function toSiteVariablesCss({ motion }: Appearance): string {
  const { cursor, cardTilt, tempo, lineDelayMs, staggerDelayMs } = motion
  const declarations = [
    `--site-cursor-ring: ${String(cursor.ringDiameterPx)}px`,
    `--site-cursor-link: ${String(cursor.linkDiameterPx)}px`,
    `--site-cursor-label: ${String(cursor.labelDiameterPx)}px`,
    // Over a label, Percorso and a project page draw the ring a little larger,
    // and a slab wider still (mockups).
    `--site-cursor-page: ${String(cursor.labelDiameterPx + 4)}px`,
    `--site-cursor-wide: ${String(toWideCursorDiameterPx(cursor.labelDiameterPx))}px`,
    `--site-line-delay: ${String(lineDelayMs * tempo)}ms`,
    `--site-stagger-delay: ${String(staggerDelayMs * tempo)}ms`,
    `--site-card-tilt-pitch: ${String(cardTilt.pitchDeg)}deg`,
    `--site-card-tilt-yaw: ${String(cardTilt.yawDeg)}deg`,
  ]
  return `[data-astryx-theme] {\n  ${declarations.join(';\n  ')};\n}`
}

/**
 * The CSS goes into a `<style>` element as raw text, where `</style>` would
 * end it. Convex already refuses unsafe font names; as a second guard, every
 * `</` becomes `<\/` (CSS reads `\/` as `/`). A bare `<` stays: media queries
 * such as `(width < 1024px)` need it, and it cannot close the element.
 */
function escapeForStyleElement(css: string): string {
  return css.replaceAll('</', '<\\/')
}

// The mockups' own fallbacks (`--font-family-body`, `--font-family-code`).
const SANS_FALLBACKS = 'system-ui, sans-serif'
/** Figtree's stand-ins until it arrives (`globals.css`). */
const FIGTREE_FALLBACKS = `"Figtree Fallback", "Figtree Fallback DejaVu", ${SANS_FALLBACKS}`
function toSansFallbacks(family: string): string {
  return family === 'Figtree' ? FIGTREE_FALLBACKS : SANS_FALLBACKS
}
const MONO_FALLBACKS = 'ui-monospace, monospace'

function toThemeFromAppearance(
  base: DefinedTheme,
  { theme, motion }: Appearance,
): DefinedTheme {
  const scale = { base: theme.basePx, ratio: theme.ratio }
  // The params own the type sizes; the base theme's weights and line heights
  // (a display heading is 800 and tight) stay as it set them.
  const typeTokens = {
    ...pickTokens(base, TEXT_WEIGHT_OR_LEADING_TOKEN),
    ...toExactFontSizeTokens(theme.basePx, theme.ratio),
  }
  const typography = {
    scale,
    body: {
      family: theme.fonts.body,
      fallbacks: toSansFallbacks(theme.fonts.body),
    },
    heading: {
      family: theme.fonts.heading,
      fallbacks: toSansFallbacks(theme.fonts.heading),
      // Replacing the heading role drops the base theme's heading weights,
      // and the params own sizes, not weights: carry them over.
      weights: readHeadingWeights(base),
    },
    code: { family: theme.fonts.code, fallbacks: MONO_FALLBACKS },
  }
  return defineTheme({
    extends: base,
    name: base.name,
    typography,
    motion: { tempo: motion.tempo, character: motion.character },
    tokens: {
      // The base theme sets its own durations and radii, which beat Astryx's
      // tempo knob and radius scale; so scale the theme's own values instead.
      ...scaleLengthTokens(base, DURATION_TOKEN, motion.tempo),
      ...toRadiusTokens(base, theme.radiusMultiplier),
      ...typeTokens,
    },
    // Astryx's touch adaptation has a scale of its own; the last rule wins,
    // so a touch screen reads the published one (ADR 0010).
    adaptations: {
      rules: [
        {
          when: { pointer: 'coarse', width: { below: 'lg' } },
          value: { typography, tokens: typeTokens },
        },
      ],
    },
  })
}

/** The sizes of the scale, as steps from the base size (`sm` is one step down). */
const FONT_SIZE_STEPS: Record<string, number> = {
  xs: -2,
  sm: -1,
  base: 0,
  lg: 1,
  xl: 2,
  '2xl': 3,
  '3xl': 4,
  '4xl': 5,
  '5xl': 6,
}
const PX_PER_REM = 16
/** Three decimals of a rem, as the mockups' own scale has them. */
const FONT_SIZE_PRECISION = 1000

/**
 * The scale as it is (a size is the base times the ratio to its step), not
 * Astryx's, which rounds each size to a whole pixel: 12.8px is not 13px.
 */
export function toExactFontSizeTokens(
  basePx: number,
  ratio: number,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(FONT_SIZE_STEPS).map(([name, step]) => [
      `--font-size-${name}`,
      `${String(Math.round((basePx * ratio ** step * FONT_SIZE_PRECISION) / PX_PER_REM) / FONT_SIZE_PRECISION)}rem`,
    ]),
  )
}

const DURATION_TOKEN = /^--duration-/
const TEXT_WEIGHT_OR_LEADING_TOKEN = /^--text-[a-z0-9-]+-(weight|leading)$/
/** Every radius but `none` and `full`, which no multiplier changes. */
const RADIUS_TOKEN = /^--radius-(?!none$|full$)/
const LENGTH = /^(-?\d*\.?\d+)(ms|px|rem)$/
const REM_PRECISION = 10_000

interface Length {
  amount: number
  unit: string
}

/** The corner radii of `base` under the multiplier, as the site gets them. */
export function toRadiusTokens(
  base: DefinedTheme,
  multiplier: number,
): Record<string, string> {
  return scaleLengthTokens(base, RADIUS_TOKEN, multiplier)
}

/** `value` as a plain length (`125ms`, `0.75rem`, `28px`), or undefined. */
function readLength(value: string): Length | undefined {
  const [, amount, unit] = LENGTH.exec(value) ?? []
  if (amount === undefined || unit === undefined) {
    return undefined
  }
  return { amount: Number(amount), unit }
}

/** Whole milliseconds and pixels; rem to four decimals. */
function formatLength({ amount, unit }: Length): string {
  const rounded =
    unit === 'rem'
      ? Math.round(amount * REM_PRECISION) / REM_PRECISION
      : Math.round(amount)
  return `${String(rounded)}${unit}`
}

/** Each `base` token matching `tokenPattern`, as it is. */
function pickTokens(
  base: DefinedTheme,
  tokenPattern: RegExp,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(base.tokens).filter(([token]) => tokenPattern.test(token)),
  )
}

/** Each `base` token matching `tokenPattern` whose value is a plain length, times `factor`. */
function scaleLengthTokens(
  base: DefinedTheme,
  tokenPattern: RegExp,
  factor: number,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(base.tokens).flatMap(([token, value]) => {
      const length = tokenPattern.test(token) ? readLength(value) : undefined
      if (length === undefined) {
        return []
      }
      return [
        [
          token,
          formatLength({ amount: length.amount * factor, unit: length.unit }),
        ],
      ]
    }),
  )
}

type FontWeight = 'normal' | 'medium' | 'semibold' | 'bold'
type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

const HEADING_LEVELS: readonly HeadingLevel[] = [1, 2, 3, 4, 5, 6]
const FONT_WEIGHTS: readonly string[] = ['normal', 'medium', 'semibold', 'bold']
const WEIGHT_TOKEN_VALUE = /^var\(--font-weight-([a-z]+)\)$/

function isFontWeight(name: string | undefined): name is FontWeight {
  return name !== undefined && FONT_WEIGHTS.includes(name)
}

/** Each heading level's weight in `base`, read from its built tokens. */
function readHeadingWeights(
  base: DefinedTheme,
): Partial<Record<HeadingLevel, FontWeight>> {
  return Object.fromEntries(
    HEADING_LEVELS.flatMap((level) => {
      const value = base.tokens[`--text-heading-${String(level)}-weight`] ?? ''
      const weight = WEIGHT_TOKEN_VALUE.exec(value)?.[1]
      return isFontWeight(weight) ? [[level, weight]] : []
    }),
  )
}
