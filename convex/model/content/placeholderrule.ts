import { toProseFieldsFromSnapshot } from './prose'
import type { Snapshot } from './snapshot'

/** `[nome cliente]`, `[...]`, `[TODO]`: a bracketed span on one line. */
const PLACEHOLDER = /\[[^[\]\n]*\]/g

/** The bracketed placeholders in one text (also read for what the assistant writes). */
export function findPlaceholders(text: string): string[] {
  return Array.from(text.matchAll(PLACEHOLDER), ([placeholder]) => placeholder)
}

/**
 * The placeholder rule (configurable in Regole, blocks by default): prose a
 * visitor would read must not hold text in square brackets left to fill in.
 * Note links and directives are parsed first, so their brackets are not
 * prose. Same finding shape as `rules.ts`, without importing it (see
 * `numeralrule.ts`).
 */
export function placeholderRule(snapshot: Snapshot) {
  return toProseFieldsFromSnapshot(snapshot).flatMap(
    ({ field, locale, text }) =>
      findPlaceholders(text).map(() => ({
        rule: 'placeholder' as const,
        severity: 'block' as const,
        field,
        locale,
        message: 'Placeholder left in the copy: write the real text',
      })),
  )
}
