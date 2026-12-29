import type { MonthOfYear } from './milestone-draft'

const MONTHS_PER_YEAR = 12

/** A month counts from its year's January when the step names only a year. */
const toMonthIndex = ({ year, month }: MonthOfYear) =>
  year * MONTHS_PER_YEAR + (month ?? 1)

/**
 * Whether a step's end comes before its start: the save the server refuses
 * (`areMilestoneFieldsInLimits`), so the CMS holds it and says why.
 */
export const isEndBeforeStart = (
  startedOn: MonthOfYear,
  endedOn: MonthOfYear,
) => toMonthIndex(endedOn) < toMonthIndex(startedOn)
