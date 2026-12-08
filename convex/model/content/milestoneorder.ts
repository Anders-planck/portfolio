import { toMonthIndex } from './milestone'
import type { SnapshotOf } from './snapshot'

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
