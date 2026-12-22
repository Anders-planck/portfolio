import { type Infer, v } from 'convex/values'

import {
  type Appearance,
  APPEARANCE_LIMITS,
  DEFAULT_APPEARANCE,
  isFontName,
  isInRange,
  type Range,
} from './appearance'

/**
 * The publish checks of the appearance (pure): every number in its range,
 * every font a name the site may write into CSS (ADR 0010). They run at
 * publish, in the editors' live checks, and again when the site is served
 * the stored params.
 */

export const appearanceProblemValidator = v.union(
  v.object({
    kind: v.literal('out-of-range'),
    /** Dotted path of the param, e.g. `motion.cursor.ringInertia`. */
    field: v.string(),
    min: v.number(),
    max: v.number(),
  }),
  v.object({
    kind: v.literal('not-a-font-name'),
    field: v.union(
      v.literal('theme.fonts.body'),
      v.literal('theme.fonts.heading'),
      v.literal('theme.fonts.code'),
    ),
  }),
)

/** Why params cannot be published; the CMS words it from its messages. */
export type AppearanceProblem = Infer<typeof appearanceProblemValidator>

interface NumberParam {
  field: string
  value: number
  range: Range
}

function listNumberParams({ theme, motion }: Appearance): NumberParam[] {
  const { cursor, magnetic, cardTilt, cursorLabels } = motion
  return [
    {
      field: 'theme.basePx',
      value: theme.basePx,
      range: APPEARANCE_LIMITS.basePx,
    },
    {
      field: 'theme.ratio',
      value: theme.ratio,
      range: APPEARANCE_LIMITS.ratio,
    },
    {
      field: 'theme.radiusMultiplier',
      value: theme.radiusMultiplier,
      range: APPEARANCE_LIMITS.radiusMultiplier,
    },
    {
      field: 'motion.tempo',
      value: motion.tempo,
      range: APPEARANCE_LIMITS.tempo,
    },
    {
      field: 'motion.entryDistancePx',
      value: motion.entryDistancePx,
      range: APPEARANCE_LIMITS.entryDistancePx,
    },
    {
      field: 'motion.staggerDelayMs',
      value: motion.staggerDelayMs,
      range: APPEARANCE_LIMITS.staggerDelayMs,
    },
    {
      field: 'motion.lineDelayMs',
      value: motion.lineDelayMs,
      range: APPEARANCE_LIMITS.lineDelayMs,
    },
    {
      field: 'motion.cursor.ringInertia',
      value: cursor.ringInertia,
      range: APPEARANCE_LIMITS.ringInertia,
    },
    {
      field: 'motion.cursor.ringDiameterPx',
      value: cursor.ringDiameterPx,
      range: APPEARANCE_LIMITS.ringDiameterPx,
    },
    {
      field: 'motion.cursor.linkDiameterPx',
      value: cursor.linkDiameterPx,
      range: APPEARANCE_LIMITS.linkDiameterPx,
    },
    {
      field: 'motion.cursor.labelDiameterPx',
      value: cursor.labelDiameterPx,
      range: APPEARANCE_LIMITS.labelDiameterPx,
    },
    {
      field: 'motion.magnetic.radiusPx',
      value: magnetic.radiusPx,
      range: APPEARANCE_LIMITS.magneticRadiusPx,
    },
    {
      field: 'motion.magnetic.strength',
      value: magnetic.strength,
      range: APPEARANCE_LIMITS.magneticStrength,
    },
    {
      field: 'motion.magnetic.textStrength',
      value: magnetic.textStrength,
      range: APPEARANCE_LIMITS.magneticTextStrength,
    },
    {
      field: 'motion.cardTilt.pitchDeg',
      value: cardTilt.pitchDeg,
      range: APPEARANCE_LIMITS.cardTiltPitchDeg,
    },
    {
      field: 'motion.cardTilt.yawDeg',
      value: cardTilt.yawDeg,
      range: APPEARANCE_LIMITS.cardTiltYawDeg,
    },
    {
      field: 'motion.cursorLabels.slab',
      value: cursorLabels.slab.length,
      range: APPEARANCE_LIMITS.cursorLabelLength,
    },
    {
      field: 'motion.cursorLabels.note',
      value: cursorLabels.note.length,
      range: APPEARANCE_LIMITS.cursorLabelLength,
    },
    {
      field: 'motion.cursorLabels.block',
      value: cursorLabels.block.length,
      range: APPEARANCE_LIMITS.cursorLabelLength,
    },
  ]
}

/** Every reason `appearance` cannot be published; empty when it can. */
export function findAppearanceProblems(
  appearance: Appearance,
): AppearanceProblem[] {
  const { fonts } = appearance.theme
  const fontParams = [
    { field: 'theme.fonts.body', name: fonts.body },
    { field: 'theme.fonts.heading', name: fonts.heading },
    { field: 'theme.fonts.code', name: fonts.code },
  ] as const
  return [
    ...listNumberParams(appearance)
      .filter(({ value, range }) => !isInRange(value, range))
      .map(({ field, range }) => ({
        kind: 'out-of-range' as const,
        field,
        min: range.min,
        max: range.max,
      })),
    ...fontParams
      .filter(({ name }) => !isFontName(name))
      .map(({ field }) => ({ kind: 'not-a-font-name' as const, field })),
  ]
}

/**
 * What the site is served for the stored params: them if they keep every
 * rule, else the defaults. A version row holds any string its validator
 * allows and only the publish rule checks them, so params written another
 * way (dashboard, import, migration) are checked again before they reach the
 * CSS.
 */
export function toServedAppearanceFromStored(
  stored: Appearance | null,
): Appearance {
  if (stored === null || findAppearanceProblems(stored).length > 0) {
    return DEFAULT_APPEARANCE
  }
  return stored
}
