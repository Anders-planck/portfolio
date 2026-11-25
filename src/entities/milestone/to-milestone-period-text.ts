import type { Locale } from '../../shared/i18n/locale'

/** A month of a year, or the whole year when `month` is null (1–12). */
export interface MonthOfYear {
  year: number
  month: number | null
}

function toMonthOfYearText({ year, month }: MonthOfYear, locale: Locale) {
  if (month === null) {
    return String(year)
  }
  const monthName = new Intl.DateTimeFormat(locale, {
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, 1)))
  return `${monthName} ${String(year)}`
}

/**
 * A milestone's period as the timeline writes it (pure): "mar 2026 — oggi",
 * "2020 — 2025", with the month in the page locale and `ongoingLabel` for a
 * step that has not ended.
 */
export function toMilestonePeriodText(
  {
    startedOn,
    endedOn,
  }: { startedOn: MonthOfYear; endedOn: MonthOfYear | null },
  locale: Locale,
  ongoingLabel: string,
): string {
  const end =
    endedOn === null ? ongoingLabel : toMonthOfYearText(endedOn, locale)
  return `${toMonthOfYearText(startedOn, locale)} — ${end}`
}
