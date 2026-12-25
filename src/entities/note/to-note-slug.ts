/** The longest slug the slug rule accepts (`MAX_SLUG_LENGTH`, `localizedslug.ts`). */
const MAX_SLUG_LENGTH = 64

/** A slug cut to the rule's length: at its last whole word, else at the limit. */
function toFittingSlug(slug: string): string {
  if (slug.length <= MAX_SLUG_LENGTH) {
    return slug
  }
  // One more character: a hyphen right after the limit ends a whole word.
  const head = slug.slice(0, MAX_SLUG_LENGTH + 1)
  const lastHyphen = head.lastIndexOf('-')
  return lastHyphen > 0
    ? head.slice(0, lastHyphen)
    : head.slice(0, MAX_SLUG_LENGTH).replace(/-$/, '')
}

/**
 * The slug a title gives (pure): its words in lowercase, accents dropped,
 * joined by hyphens and cut to 64 characters, as the slug rule wants them;
 * '' for a title without any. A slug too short is left to the rule.
 */
export function toNoteSlug(title: string): string {
  return toFittingSlug(
    title
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''),
  )
}
