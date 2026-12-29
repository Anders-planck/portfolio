const MONTHS = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
] as const

/** What the CMS says around a date: a project's period and a step's alike. */
export const CMS_DATE_MESSAGES = {
  months: MONTHS,
  /** Under a year out of range, which stays in its field unsaved. */
  yearError: (min: number, max: number) =>
    `Scrivi un anno da ${String(min)} a ${String(max)}.`,
  /** Under an end that comes before its start, which it names. */
  endBeforeStart: ({ year, month }: { year: number; month: number | null }) =>
    `È prima dell’inizio, ${month === null ? '' : `${MONTHS[month - 1] ?? ''} `}${String(year)}.`,
}
