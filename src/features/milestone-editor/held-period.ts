import type { MonthOfYear } from '../../entities/milestone/milestone-draft'

/** A step's period, its end absent while the step is going on. */
export interface Period {
  startedOn: MonthOfYear
  endedOn: MonthOfYear | null
}

const toMonthText = (date: MonthOfYear | null) =>
  date === null ? '' : `${String(date.year)}.${String(date.month ?? '')}`

const toMonthFromText = (text: string): MonthOfYear | null => {
  if (text === '') {
    return null
  }
  const [year = '', month = ''] = text.split('.')
  return { year: Number(year), month: month === '' ? null : Number(month) }
}

/**
 * A period as the page's held texts keep it (`HeldTexts` holds strings):
 * «2023.3 2019.10», a date without its month «2025.», no end «2023.3 ».
 */
export const toHeldPeriodText = ({ startedOn, endedOn }: Period) =>
  `${toMonthText(startedOn)} ${toMonthText(endedOn)}`

/** The period a held text keeps; null for a text that holds none. */
export function toPeriodFromHeldText(text: string): Period | null {
  const [start = '', end = ''] = text.split(' ')
  const startedOn = toMonthFromText(start)
  return startedOn === null
    ? null
    : { startedOn, endedOn: toMonthFromText(end) }
}
