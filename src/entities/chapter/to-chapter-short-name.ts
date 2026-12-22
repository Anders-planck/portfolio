/**
 * A chapter's short name (cms-pagine, column "Capitolo"): its index label,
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
