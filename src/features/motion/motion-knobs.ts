import type { Appearance } from '../../entities/appearance/appearance'

/**
 * The site's own motion knobs, beside Astryx tempo and character (user
 * story 36). Durations and curves are not here: they are the theme's
 * duration and easing tokens, which the published tempo and character
 * already set in the CSS (ADR 0010).
 */
export interface MotionKnobs {
  /** How far a revealed block travels up as it fades in. */
  entryDistancePx: number
  /** Delay between two items of a staggered list. */
  staggerDelayMs: number
  /** Delay between the lines of a title that rises line by line. */
  lineDelayMs: number
  /** Whether the custom cursor is drawn at all (fine pointer, motion allowed). */
  isCursorEnabled: boolean
  /** Share of the distance the cursor ring closes each frame (0–1). */
  ringInertia: number
  /** Ring diameter at rest, over a link and over an action label. */
  ringDiameterPx: number
  linkDiameterPx: number
  labelDiameterPx: number
  /** Pointer distance from a magnetic control's centre where it starts to pull. */
  magneticRadiusPx: number
  /** Share of the pointer offset a magnetic control follows (0–1). */
  magneticStrength: number
  /** Share of the pointer offset a magnetic control's label adds on top. */
  magneticTextStrength: number
  /** How far a project card leans toward the pointer, per axis. */
  cardTiltPitchDeg: number
  cardTiltYawDeg: number
  /** Which entrances and scroll aids are on. */
  isTitleLinesOn: boolean
  isStaggerOn: boolean
  isReadingBarOn: boolean
  isTocFollowingOn: boolean
  /** What the ring says over a slab, a note row and the Block; empty is the site's own word. */
  cursorLabels: { slab: string; note: string; block: string }
}

/**
 * What holds before the owner publishes Motion, and on the server's first
 * paint: the defaults of the motion screen in the CMS mockup (cms-animazioni),
 * the same values as the appearance's defaults in Convex.
 */
export const DEFAULT_MOTION_KNOBS: MotionKnobs = {
  entryDistancePx: 28,
  staggerDelayMs: 60,
  lineDelayMs: 70,
  isCursorEnabled: true,
  ringInertia: 0.18,
  ringDiameterPx: 32,
  linkDiameterPx: 56,
  labelDiameterPx: 84,
  magneticRadiusPx: 200,
  magneticStrength: 0.35,
  magneticTextStrength: 0.12,
  cardTiltPitchDeg: 0,
  cardTiltYawDeg: 6,
  isTitleLinesOn: true,
  isStaggerOn: true,
  isReadingBarOn: true,
  isTocFollowingOn: true,
  cursorLabels: { slab: '', note: '', block: '' },
}

/**
 * The knobs of the published motion: tempo scales every theme duration, so it
 * scales the stagger and the line delay too, and the reveal keeps its rhythm.
 */
export function toMotionKnobsFromMotion(
  motion: Appearance['motion'],
): MotionKnobs {
  const { cursor, magnetic, cardTilt, entries, cursorLabels } = motion
  return {
    entryDistancePx: motion.entryDistancePx,
    staggerDelayMs: motion.staggerDelayMs * motion.tempo,
    lineDelayMs: motion.lineDelayMs * motion.tempo,
    isCursorEnabled: cursor.isEnabled,
    ringInertia: cursor.ringInertia,
    ringDiameterPx: cursor.ringDiameterPx,
    linkDiameterPx: cursor.linkDiameterPx,
    labelDiameterPx: cursor.labelDiameterPx,
    magneticRadiusPx: magnetic.radiusPx,
    magneticStrength: magnetic.strength,
    magneticTextStrength: magnetic.textStrength,
    cardTiltPitchDeg: cardTilt.pitchDeg,
    cardTiltYawDeg: cardTilt.yawDeg,
    isTitleLinesOn: entries.titleLines,
    isStaggerOn: entries.staggeredLists,
    isReadingBarOn: entries.readingBar,
    isTocFollowingOn: entries.tocFollowsScroll,
    cursorLabels,
  }
}
