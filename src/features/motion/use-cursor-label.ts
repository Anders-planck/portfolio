import type { MotionKnobs } from './motion-knobs'
import { useMotionSettings } from './use-motion-settings'

/** Where the cursor ring shows a label of its own. */
export type CursorPlace = keyof MotionKnobs['cursorLabels']

/**
 * The word the cursor ring says over `place`: the one the owner set in the CMS
 * (the same in every language), else `fallback`, the site's own translated word.
 */
export function useCursorLabel(place: CursorPlace, fallback: string): string {
  const { knobs } = useMotionSettings()
  const label = knobs.cursorLabels[place].trim()
  return label === '' ? fallback : label
}
