import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import type { Locale } from '../../shared/i18n/locale'

type HomeView = FunctionReturnType<typeof api.home.getPublished>
type HomeSection = Extract<
  HomeView,
  { status: 'ready' }
>['chapters'][number]['section']

/** A month of a year, or the whole year when `month` is null (1–12). */
export type MonthOfYear = Extract<
  HomeSection,
  { kind: 'milestones' }
>['milestones'][number]['startedOn']

/** "mar", in the page locale (1–12). */
export function toShortMonthName(month: number, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2000, month - 1, 1)))
}

function toMonthOfYearText({ year, month }: MonthOfYear, locale: Locale) {
  if (month === null) {
    return String(year)
  }
  return `${toShortMonthName(month, locale)} ${String(year)}`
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
