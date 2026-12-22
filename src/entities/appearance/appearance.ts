import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'

/** Published theme and motion params, as Convex validated them. */
export type Appearance = FunctionReturnType<typeof api.appearance.getPublished>

/** Compares field by field, so the key order of the two objects never matters. */
export function isSameAppearance(left: Appearance, right: Appearance): boolean {
  return toAppearanceKey(left) === toAppearanceKey(right)
}

/** One string per distinct appearance, whatever the key order of the object. */
export function toAppearanceKey({ theme, motion }: Appearance): string {
  return JSON.stringify([
    theme.basePx,
    theme.ratio,
    theme.fonts.body,
    theme.fonts.heading,
    theme.fonts.code,
    theme.radiusMultiplier,
    theme.mode,
    motion.tempo,
    motion.character,
    motion.entryDistancePx,
    motion.staggerDelayMs,
    motion.lineDelayMs,
    ...toCursorValues(motion.cursor),
    motion.magnetic.radiusPx,
    motion.magnetic.strength,
    motion.magnetic.textStrength,
    motion.cardTilt.pitchDeg,
    motion.cardTilt.yawDeg,
    motion.entries.titleLines,
    motion.entries.staggeredLists,
    motion.entries.readingBar,
    motion.entries.tocFollowsScroll,
    motion.cursorLabels.slab,
    motion.cursorLabels.note,
    motion.cursorLabels.block,
  ])
}

function toCursorValues(cursor: Appearance['motion']['cursor']) {
  return [
    cursor.isEnabled,
    cursor.ringInertia,
    cursor.ringDiameterPx,
    cursor.linkDiameterPx,
    cursor.labelDiameterPx,
  ]
}

/**
 * The `data-theme` of `<html>` for a colour mode: light and dark force it;
 * system leaves it out, so the reader's preference decides.
 */
export function toHtmlDataThemeFromMode(
  mode: Appearance['theme']['mode'],
): 'light' | 'dark' | undefined {
  return mode === 'system' ? undefined : mode
}
