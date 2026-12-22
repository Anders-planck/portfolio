import type { Appearance } from './appearance'

/**
 * The site's default appearance (the same values as Convex's
 * DEFAULT_APPEARANCE, which src/ may not import), with `change` applied.
 */
export function createAppearance(
  change: {
    theme?: Partial<Appearance['theme']>
    motion?: Partial<Appearance['motion']>
  } = {},
): Appearance {
  return {
    theme: {
      basePx: 16,
      ratio: 1.25,
      fonts: { body: 'Figtree', heading: 'Figtree', code: 'ui-monospace' },
      radiusMultiplier: 1,
      mode: 'system',
      ...change.theme,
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
      ...change.motion,
    },
  }
}
