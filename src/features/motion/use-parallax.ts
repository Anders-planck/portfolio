import { type RefCallback, useCallback } from 'react'

import { followParallax } from './follow-parallax'
import { canFollowPointer, useMotionSettings } from './use-motion-settings'

/** The mockup's drift of the opening's text (Home, `textT`). */
const OPENING_DRIFT = { xPx: -10, yPx: -6 }

/**
 * The element this ref is on drifts against the pointer while `isOn`. Off on
 * touch and with reduced motion (ADR 0008, resolutions 8 and 9).
 */
export function useParallax<Target extends HTMLElement>(
  isOn: boolean,
): RefCallback<Target> {
  const canDrift = canFollowPointer(useMotionSettings()) && isOn
  return useCallback(
    (element: Target | null) =>
      element === null || !canDrift
        ? undefined
        : followParallax(element, OPENING_DRIFT),
    [canDrift],
  )
}
