import type { MonthOfYear } from './milestone-draft'

/**
 * Whether a step's end comes before its start: the save the server refuses
 * (`isPeriodBackwards`, through `areMilestoneFieldsInLimits`), so the CMS
 * holds it and says why. A date without its month is its whole year. The
 * CMS may not import the server's rule; a test runs both on the same dates.
 */
export const isEndBeforeStart = (
  startedOn: MonthOfYear,
  endedOn: MonthOfYear,
) =>
  endedOn.year < startedOn.year ||
  (endedOn.year === startedOn.year &&
    endedOn.month !== null &&
    startedOn.month !== null &&
    endedOn.month < startedOn.month)
