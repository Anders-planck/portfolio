import { findAppearanceProblems } from '../appearanceproblems'
import type { Snapshot } from './snapshot'

/**
 * The appearance publishes only with params the site may turn into CSS
 * (ADR 0010): numbers in their ranges and font names without characters that
 * could leave a CSS declaration. Same finding shape as `rules.ts`, without
 * importing it (see `numeralrule.ts`).
 */
export function appearanceRule(snapshot: Snapshot) {
  if (snapshot.collection !== 'appearance') {
    return []
  }
  return findAppearanceProblems(snapshot.fields).map((problem) => ({
    rule:
      problem.kind === 'out-of-range'
        ? ('appearance-range' as const)
        : ('appearance-font-name' as const),
    severity: 'block' as const,
    field: problem.field,
    locale: null,
    message:
      problem.kind === 'out-of-range'
        ? `The value must be between ${String(problem.min)} and ${String(problem.max)}`
        : 'The font name may hold letters, digits, hyphens and single spaces only',
  }))
}
