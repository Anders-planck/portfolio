/** The Selector's value for "the whole year" (a month is 1–12). */
export const WHOLE_YEAR_VALUE = 'year'

/**
 * The choices of a month Selector (pure): the whole year first, then the
 * twelve months, short as in the rows, named in `locale` by `Intl`.
 */
export function toMonthOptions(
  wholeYearLabel: string,
  locale: string,
): { value: string; label: string }[] {
  const formatter = new Intl.DateTimeFormat(locale, {
    month: 'short',
    timeZone: 'UTC',
  })
  return [
    { value: WHOLE_YEAR_VALUE, label: wholeYearLabel },
    ...Array.from({ length: 12 }, (_, monthIndex) => ({
      value: String(monthIndex + 1),
      label: formatter.format(new Date(Date.UTC(2026, monthIndex, 1))),
    })),
  ]
}

/** The month a Selector value names, or null for the whole year. */
export function toMonthFromOptionValue(value: string): number | null {
  const month = Number(value)
  return Number.isInteger(month) && month >= 1 && month <= 12 ? month : null
}
