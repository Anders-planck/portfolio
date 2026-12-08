const DATE_TIME_FORMAT = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** An instant as the CMS says it, in the owner's time zone: "2 dic 2026, 09:00". */
export function formatCmsDateTime(epochMs: number): string {
  return DATE_TIME_FORMAT.format(epochMs)
}
