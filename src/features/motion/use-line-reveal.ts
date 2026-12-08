import { type RefCallback, useCallback } from 'react'

import { revealLines } from './reveal-lines'
import { useMotionSettings } from './use-motion-settings'

/**
 * Line reveal: the lines of the heading this ref is on rise one after
 * another, as far apart as the published line delay says. With reduced
 * motion, or with the entrance switched off in the CMS, the heading is simply there.
 */
export function useLineReveal<
  Target extends HTMLElement,
>(): RefCallback<Target> {
  const { mode, knobs } = useMotionSettings()
  const { lineDelayMs, isTitleLinesOn } = knobs
  return useCallback(
    (element: Target | null) => {
      if (element === null || mode === 'reduced' || !isTitleLinesOn) {
        return undefined
      }
      return revealLines(element, { lineDelayMs })
    },
    [mode, lineDelayMs, isTitleLinesOn],
  )
}
