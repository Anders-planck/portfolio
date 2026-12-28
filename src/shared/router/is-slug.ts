/** Lowercase words joined by hyphens, like a project key. */
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MIN_SLUG_LENGTH = 2
const MAX_SLUG_LENGTH = 64

/**
 * Whether `value` is an address the publish rule takes (`isSlug` in
 * `convex/model/content/localizedslug.ts`, which `src/` cannot import).
 */
export function isSlug(value: string): boolean {
  return (
    value.length >= MIN_SLUG_LENGTH &&
    value.length <= MAX_SLUG_LENGTH &&
    SLUG_PATTERN.test(value)
  )
}
