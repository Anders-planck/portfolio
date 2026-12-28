/** Lowercase words joined by hyphens, of any length. */
const NOTE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * Whether `slug` is one the note's publish rule takes (`findSlugFindings` in
 * `convex/model/notes/noterule.ts`, which `src/` cannot import).
 */
export function isNoteSlug(slug: string): boolean {
  return NOTE_SLUG.test(slug)
}
