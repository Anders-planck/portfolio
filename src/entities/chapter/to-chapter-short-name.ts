/**
 * A chapter's short name (the Pagine board, column "Capitolo"): its index label,
 * else its eyebrow.
 */
export function toChapterShortName({
  eyebrow,
  indexLabel,
}: {
  eyebrow: string
  indexLabel?: string | undefined
}): string {
  return indexLabel === undefined || indexLabel === '' ? eyebrow : indexLabel
}
