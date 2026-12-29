const TIME_FORMAT = new Intl.DateTimeFormat('it-IT', {
  hour: '2-digit',
  minute: '2-digit',
})

/** The time alone, in the owner's time zone: "14:35". */
export function formatCmsTime(epochMs: number): string {
  return TIME_FORMAT.format(epochMs)
}
