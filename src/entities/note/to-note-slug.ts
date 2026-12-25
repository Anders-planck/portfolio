/**
 * The slug a title gives (pure): its words in lowercase, accents dropped,
 * joined by hyphens, as the note's slug rule wants them; '' for a title
 * without any.
 */
export function toNoteSlug(title: string): string {
  return title
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
