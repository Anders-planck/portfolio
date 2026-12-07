import type { MonthOfYear } from './milestone'
import type { SnapshotOf } from './snapshot'

const MONTHS_PER_YEAR = 12

/** A step dated by its year only sorts as if it began in January. */
function toMonthIndex({ year, month }: MonthOfYear) {
  return year * MONTHS_PER_YEAR + (month ?? 1)
}

/**
 * The career steps in chronological order, oldest first (pure; resolution
 * 12): Home's timeline and Percorso share it. Steps that began in the same
 * month go by key, so the order never changes between reads.
 */
export function sortMilestonesChronologically(
  milestones: readonly SnapshotOf<'milestone'>[],
): SnapshotOf<'milestone'>[] {
  return [...milestones].sort(
    (first, second) =>
      toMonthIndex(first.fields.startedOn) -
        toMonthIndex(second.fields.startedOn) ||
      first.key.localeCompare(second.key),
  )
}
