const DATE_TIME_FORMAT = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const DAY_FORMAT = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'long',
})

/** An instant as the CMS says it, in the owner's time zone: "2 dic 2026, 09:00". */
export function formatCmsDateTime(epochMs: number): string {
  return DATE_TIME_FORMAT.format(epochMs)
}

/** The day alone, for a date near now: "20 dicembre". */
export function formatCmsDay(epochMs: number): string {
  return DAY_FORMAT.format(epochMs)
}
