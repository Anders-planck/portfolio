const DAY_FORMAT = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'long',
})

/** The day alone, for a date near now, in the owner's time zone: "20 dicembre". */
export function formatCmsDay(epochMs: number): string {
  return DAY_FORMAT.format(epochMs)
}
