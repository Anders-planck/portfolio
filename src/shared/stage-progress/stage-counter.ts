/**
 * The header's counter of a Stage's progress ("007 / 100"), and its mark, by
 * which `arrival-script.tsx` writes it before the scripts arrive.
 */
export const STAGE_COUNTER_ATTRIBUTE = 'data-stage-counter'

// The two functions below also run inlined in `arrival-script.tsx`, by their
// source: they may use nothing from outside their own body.

/** The Stage's progress (0–1) in whole percent, as the counter shows it. */
export function toStagePercent(progress: number): number {
  return Math.round(progress * 100)
}

/** The counter's text: the percent in three digits, out of 100 (not prose). */
export function toCounterText(percent: number): string {
  return `${String(percent).padStart(3, '0')} / 100`
}
