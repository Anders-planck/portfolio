import { type Infer, v } from 'convex/values'

/**
 * Appearance: the published theme and motion params (ADR 0010), one document
 * of the content store (`appearance/site`, ADR 0003). Pure domain rules for
 * the Convex functions: validators, defaults and limits. The publish checks
 * are in `appearanceproblems.ts`; the site turns validated params into Astryx
 * CSS and knobs (src/entities/appearance).
 */

export const colorModeValidator = v.union(
  v.literal('light'),
  v.literal('dark'),
  v.literal('system'),
)

export const themeParamsValidator = v.object({
  /** Body text size in px; the type scale grows from it. */
  basePx: v.number(),
  /** Ratio between two steps of the type scale. */
  ratio: v.number(),
  /** Font family names, without fallbacks: the site appends them. */
  fonts: v.object({
    body: v.string(),
    heading: v.string(),
    code: v.string(),
  }),
  /** Multiplies every corner radius of the theme; 0 is square. */
  radiusMultiplier: v.number(),
  mode: colorModeValidator,
})

export const motionCharacterValidator = v.union(
  v.literal('crisp'),
  v.literal('standard'),
  v.literal('expressive'),
)

export const motionParamsValidator = v.object({
  /** Multiplies every motion duration of the theme. */
  tempo: v.number(),
  character: motionCharacterValidator,
  /** How far a revealed block travels up as it fades in. */
  entryDistancePx: v.number(),
  /** Delay between two items of a staggered list. */
  staggerDelayMs: v.number(),
  /** Delay between the lines of a title that rises line by line. */
  lineDelayMs: v.number(),
  cursor: v.object({
    isEnabled: v.boolean(),
    /** Share of the distance the ring closes each frame. */
    ringInertia: v.number(),
    /** Ring diameter at rest, over a link and over an action label. */
    ringDiameterPx: v.number(),
    linkDiameterPx: v.number(),
    labelDiameterPx: v.number(),
  }),
  magnetic: v.object({
    /** Pointer distance from a control's centre where it starts to pull. */
    radiusPx: v.number(),
    /** Share of the pointer offset the control follows. */
    strength: v.number(),
    /** Share of the pointer offset the control's label adds on top. */
    textStrength: v.number(),
  }),
  /** How far a project card leans toward the pointer, per axis. */
  cardTilt: v.object({ pitchDeg: v.number(), yawDeg: v.number() }),
  /** Which entrances and scroll aids the site shows; each can be switched off. */
  entries: v.object({
    titleLines: v.boolean(),
    staggeredLists: v.boolean(),
    readingBar: v.boolean(),
    tocFollowsScroll: v.boolean(),
  }),
  /**
   * What the cursor ring says over a slab, a note row and the Block. Empty
   * means the site's own word, which is translated; a word set here is the
   * same in every language.
   */
  cursorLabels: v.object({
    slab: v.string(),
    note: v.string(),
    block: v.string(),
  }),
})

export const appearanceValidator = v.object({
  theme: themeParamsValidator,
  motion: motionParamsValidator,
})

/**
 * What a stored appearance may hold: documents saved before the motion params
 * of ticket 16 only have tempo and character, so every later param is
 * optional in storage (a required one would fail the push on an existing
 * row) and `toAppearance` fills it from the defaults on every read.
 */
export const storedMotionParamsValidator = v.object({
  tempo: v.number(),
  character: motionCharacterValidator,
  entryDistancePx: v.optional(v.number()),
  staggerDelayMs: v.optional(v.number()),
  lineDelayMs: v.optional(v.number()),
  cursor: v.optional(motionParamsValidator.fields.cursor),
  // `textStrength` came after the magnet itself, so it is optional too.
  magnetic: v.optional(
    v.object({
      ...motionParamsValidator.fields.magnetic.fields,
      textStrength: v.optional(v.number()),
    }),
  ),
  cardTilt: v.optional(motionParamsValidator.fields.cardTilt),
  entries: v.optional(motionParamsValidator.fields.entries),
  cursorLabels: v.optional(motionParamsValidator.fields.cursorLabels),
})

export const storedAppearanceValidator = v.object({
  theme: themeParamsValidator,
  motion: storedMotionParamsValidator,
})

export type Appearance = Infer<typeof appearanceValidator>

/**
 * What the site renders before anything is published (resolution 11): the
 * mockups' light palette, their type scale (base 16, ratio 1.25) and fonts.
 */
export const DEFAULT_APPEARANCE: Appearance = {
  theme: {
    basePx: 16,
    ratio: 1.25,
    fonts: { body: 'Figtree', heading: 'Figtree', code: 'SF Mono' },
    radiusMultiplier: 1,
    mode: 'light',
  },
  motion: {
    tempo: 1,
    character: 'standard',
    entryDistancePx: 28,
    staggerDelayMs: 60,
    lineDelayMs: 70,
    cursor: {
      isEnabled: true,
      ringInertia: 0.18,
      ringDiameterPx: 32,
      linkDiameterPx: 56,
      labelDiameterPx: 84,
    },
    magnetic: { radiusPx: 200, strength: 0.35, textStrength: 0.12 },
    cardTilt: { pitchDeg: 0, yawDeg: 6 },
    entries: {
      titleLines: true,
      staggeredLists: true,
      readingBar: true,
      tocFollowsScroll: true,
    },
    cursorLabels: { slab: '', note: '', block: '' },
  },
}

export type StoredAppearance = Infer<typeof storedAppearanceValidator>

/**
 * A magnet saved before the label had a strength of its own: the label
 * followed 12/35 of the button's, so it keeps doing that.
 */
function toMagnetic(
  stored: StoredAppearance['motion']['magnetic'],
): Appearance['motion']['magnetic'] {
  if (stored === undefined) {
    return DEFAULT_APPEARANCE.motion.magnetic
  }
  const { radiusPx, strength, textStrength = (strength * 12) / 35 } = stored
  return {
    radiusPx: clamp(radiusPx, APPEARANCE_LIMITS.magneticRadiusPx),
    strength: clamp(strength, APPEARANCE_LIMITS.magneticStrength),
    textStrength: clamp(textStrength, APPEARANCE_LIMITS.magneticTextStrength),
  }
}

/**
 * A stored number brought inside its range: the ranges got narrower, and a
 * value saved before must not cost the site its whole appearance.
 */
function clamp(value: number, { min, max }: Range): number {
  return Math.min(Math.max(value, min), max)
}

/** The appearance a stored one stands for: later params default. */
export function toAppearance(stored: StoredAppearance): Appearance {
  const defaults = DEFAULT_APPEARANCE.motion
  const {
    entryDistancePx = defaults.entryDistancePx,
    staggerDelayMs = defaults.staggerDelayMs,
    lineDelayMs = defaults.lineDelayMs,
    cursor = defaults.cursor,
    cardTilt = defaults.cardTilt,
  } = stored.motion
  const limits = APPEARANCE_LIMITS
  return {
    theme: stored.theme,
    motion: {
      tempo: stored.motion.tempo,
      character: stored.motion.character,
      entryDistancePx: clamp(entryDistancePx, limits.entryDistancePx),
      staggerDelayMs: clamp(staggerDelayMs, limits.staggerDelayMs),
      lineDelayMs: clamp(lineDelayMs, limits.lineDelayMs),
      cursor: {
        ...cursor,
        ringInertia: clamp(cursor.ringInertia, limits.ringInertia),
      },
      magnetic: toMagnetic(stored.motion.magnetic),
      cardTilt: {
        pitchDeg: clamp(cardTilt.pitchDeg, limits.cardTiltPitchDeg),
        yawDeg: clamp(cardTilt.yawDeg, limits.cardTiltYawDeg),
      },
      entries: stored.motion.entries ?? defaults.entries,
      cursorLabels: stored.motion.cursorLabels ?? defaults.cursorLabels,
    },
  }
}

export interface Range {
  min: number
  max: number
}

/**
 * Ranges every published number must fall in; Astryx clamps tempo to the
 * same. The CMS reads them (`appearance.getEditorLimits`) for its inputs, so
 * both sides use one rule.
 */
export const APPEARANCE_LIMITS = {
  basePx: { min: 12, max: 24 },
  ratio: { min: 1.05, max: 1.6 },
  radiusMultiplier: { min: 0, max: 3 },
  tempo: { min: 0.75, max: 1.5 },
  entryDistancePx: { min: 0, max: 60 },
  staggerDelayMs: { min: 0, max: 200 },
  lineDelayMs: { min: 0, max: 200 },
  ringInertia: { min: 0.05, max: 0.5 },
  ringDiameterPx: { min: 16, max: 96 },
  linkDiameterPx: { min: 16, max: 128 },
  labelDiameterPx: { min: 48, max: 160 },
  magneticRadiusPx: { min: 60, max: 320 },
  magneticStrength: { min: 0, max: 0.6 },
  magneticTextStrength: { min: 0, max: 0.4 },
  cardTiltPitchDeg: { min: 0, max: 15 },
  cardTiltYawDeg: { min: 0, max: 15 },
  /** Characters of a cursor label: the ring is a few dozen pixels wide. */
  cursorLabelLength: { min: 0, max: 16 },
} as const satisfies Record<string, Range>

export const appearanceLimitsValidator = v.object({
  basePx: v.object({ min: v.number(), max: v.number() }),
  ratio: v.object({ min: v.number(), max: v.number() }),
  radiusMultiplier: v.object({ min: v.number(), max: v.number() }),
  tempo: v.object({ min: v.number(), max: v.number() }),
  entryDistancePx: v.object({ min: v.number(), max: v.number() }),
  staggerDelayMs: v.object({ min: v.number(), max: v.number() }),
  lineDelayMs: v.object({ min: v.number(), max: v.number() }),
  ringInertia: v.object({ min: v.number(), max: v.number() }),
  ringDiameterPx: v.object({ min: v.number(), max: v.number() }),
  linkDiameterPx: v.object({ min: v.number(), max: v.number() }),
  labelDiameterPx: v.object({ min: v.number(), max: v.number() }),
  magneticRadiusPx: v.object({ min: v.number(), max: v.number() }),
  magneticStrength: v.object({ min: v.number(), max: v.number() }),
  magneticTextStrength: v.object({ min: v.number(), max: v.number() }),
  cardTiltPitchDeg: v.object({ min: v.number(), max: v.number() }),
  cardTiltYawDeg: v.object({ min: v.number(), max: v.number() }),
  cursorLabelLength: v.object({ min: v.number(), max: v.number() }),
})

/**
 * A font family name the site may write into CSS: words of letters, digits
 * and hyphens separated by single spaces. Quotes, commas, semicolons or braces
 * could break out of the declaration, so they never pass.
 */
const FONT_NAME = /^[A-Za-z][A-Za-z0-9-]*( [A-Za-z0-9][A-Za-z0-9-]*)*$/
const FONT_NAME_MAX_LENGTH = 64
/** CSS-wide keywords: as a family they would not name a font at all. */
const CSS_WIDE_KEYWORDS: readonly string[] = [
  'inherit',
  'initial',
  'unset',
  'revert',
  'revert-layer',
  'default',
]

export function isFontName(name: string): boolean {
  return (
    name.length <= FONT_NAME_MAX_LENGTH &&
    FONT_NAME.test(name) &&
    !CSS_WIDE_KEYWORDS.includes(name.toLowerCase())
  )
}

export function isInRange(value: number, range: Range): boolean {
  return Number.isFinite(value) && value >= range.min && value <= range.max
}
