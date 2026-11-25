import { toProseFieldsFromSnapshot } from './prose'
import type { Snapshot } from './snapshot'

/** `[nome cliente]`, `[...]`, `[TODO]`: a bracketed span on one line. */
const PLACEHOLDER = /\[[^[\]\n]*\]/g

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
      Array.from(text.matchAll(PLACEHOLDER), ([placeholder]) => ({
        rule: 'placeholder',
        severity: 'block' as const,
        field,
        locale,
        message: `Placeholder "${placeholder}": write the real text`,
      })),
  )
}
