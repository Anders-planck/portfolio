import {
  type MonthOfYear,
  toMilestonePeriodText,
} from '../../entities/milestone/to-milestone-period-text'
import type { Locale } from '../../shared/i18n/locale'

function toMonthName(month: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2000, month - 1, 1)))
}

/**
 * When a project was made, as its chip line writes it (pure, mockup
 * ProgettoView): "ago–ott 2025", "2025–2026", "2026"; a project still going
 * on reads like a step, "mar 2026 — oggi".
 */
export function toProjectWhenText(
  period: { startedOn: MonthOfYear; endedOn: MonthOfYear | null },
  locale: Locale,
  ongoingLabel: string,
): string {
  const { startedOn, endedOn } = period
  if (endedOn === null) {
    return toMilestonePeriodText(period, locale, ongoingLabel)
  }
  const isSameYear = startedOn.year === endedOn.year
  if (startedOn.month === null || endedOn.month === null) {
    return isSameYear
      ? String(startedOn.year)
      : `${String(startedOn.year)}–${String(endedOn.year)}`
  }
  const start = toMonthName(startedOn.month, locale)
  const end = `${toMonthName(endedOn.month, locale)} ${String(endedOn.year)}`
  if (!isSameYear) {
    return `${start} ${String(startedOn.year)}–${end}`
  }
  return startedOn.month === endedOn.month ? end : `${start}–${end}`
}
