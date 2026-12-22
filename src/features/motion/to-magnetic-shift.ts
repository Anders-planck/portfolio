import type { Rect } from './to-untransformed-rect'
import type { ViewportPosition } from './viewport-position'

export interface MagneticOptions {
  radiusPx: number
  strength: number
  /** The share the control's `data-magnet-label` adds on top. */
  textStrength: number
  /**
   * Never lean left by more than the parent's column gap, so the control
   * stays clear of the one before it.
   */
  shouldStayInItsGap?: boolean
}

/** How far the control moves, in px. */
interface MagneticShift {
  translateXPx: number
  translateYPx: number
}

/**
 * How far a control moves toward the pointer: a share of the offset from its
 * centre while the pointer is within the radius, nothing outside it.
 */
export function toMagneticShift(
  rect: Rect,
  pointer: ViewportPosition,
  { radiusPx, strength }: Pick<MagneticOptions, 'radiusPx' | 'strength'>,
): MagneticShift | undefined {
  const offsetX = pointer.left - (rect.left + rect.width / 2)
  const offsetY = pointer.top - (rect.top + rect.height / 2)
  if (Math.hypot(offsetX, offsetY) >= radiusPx) {
    return undefined
  }
  return { translateXPx: offsetX * strength, translateYPx: offsetY * strength }
}
