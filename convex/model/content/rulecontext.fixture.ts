import { NO_RESERVED_TERMS } from '../reserved/matcher'
import type { RuleContext } from './rulecontext'

/** A rule context with nothing in it, for rule tests to fill what they need. */
export function toRuleContext(
  overrides: Partial<RuleContext> = {},
): RuleContext {
  return {
    metricKeys: new Set(),
    metricKeysWithoutValue: new Set(),
    noteSlugClaims: [],
    slugClaims: [],
    noteCount: 0,
    projectKeys: new Set(),
    shownProjectKeys: new Set(),
    media: new Map(),
    reservedTerms: NO_RESERVED_TERMS,
    ruleSettings: new Map(),
    unreviewedAiFields: [],
    pageChapterKeys: new Map(),
    milestoneFaces: new Map(),
    ...overrides,
  }
}
