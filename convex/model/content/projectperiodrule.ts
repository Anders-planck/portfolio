import type { MonthOfYear } from './milestone'
import type { Snapshot } from './snapshot'

/**
 * Whether a period runs backwards: a project's, and a step's on save
 * (`areMilestoneFieldsInLimits`). The one comparison of the two. A date
 * without its month reads as its whole year: an end of «2025» after a start
 * of «agosto 2025» is not before it.
 */
export const isPeriodBackwards = (
  startedOn: MonthOfYear,
  endedOn: MonthOfYear,
) =>
  endedOn.year < startedOn.year ||
  (endedOn.year === startedOn.year &&
    endedOn.month !== null &&
    startedOn.month !== null &&
    endedOn.month < startedOn.month)

/**
 * A project's end cannot come before its start (C-D6). The dates are saved as
 * written, so the owner keeps what they typed, but a period that runs
 * backwards blocks the publish. Structural, so it always blocks (not in
 * Regole). Same finding shape as `rules.ts`, without importing it (see
 * `numeralrule.ts`).
 */
export function projectPeriodRule(snapshot: Snapshot) {
  if (snapshot.collection !== 'project') {
    return []
  }
  const { startedOn, endedOn } = snapshot.fields
  return endedOn !== null && isPeriodBackwards(startedOn, endedOn)
    ? [
        {
          rule: 'project-period' as const,
          severity: 'block' as const,
          field: 'endedOn.year',
          locale: null,
          message: 'A project cannot end before it starts',
        },
      ]
    : []
}
