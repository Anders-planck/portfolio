import {
  findMalformedReferences,
  listReferencedMetricKeys,
} from '../metrics/references'
import { toProseFieldsFromSnapshot } from './prose'
import type { RuleContext } from './rulecontext'
import type { Snapshot } from './snapshot'

/**
 * The metric-reference publish rule (ADR 0004): every `{{m:key}}` in prose
 * names a metric that exists and has a value (published without one, the
 * site would have no figure to put in the sentence), and nothing that tries
 * to be a reference is malformed (`{{ m:key }}`, `{{M:key}}`), which would
 * render as raw text.
 * Same finding shape as `rules.ts`, without importing it (see `numeralrule.ts`).
 */
export function referenceRule(snapshot: Snapshot, context: RuleContext) {
  return toProseFieldsFromSnapshot(snapshot).flatMap(
    ({ field, locale, text }) => [
      ...findMalformedReferences(text).map(() => ({
        rule: 'malformed-metric-reference' as const,
        severity: 'block' as const,
        field,
        locale,
        message: 'Malformed metric reference: write {{m:key}}',
      })),
      ...listReferencedMetricKeys(text)
        .filter((key) => !context.metricKeys.has(key))
        .map(() => ({
          rule: 'unknown-metric' as const,
          severity: 'block' as const,
          field,
          locale,
          message: 'No metric has this key',
        })),
      ...listReferencedMetricKeys(text)
        .filter((key) => context.metricKeysWithoutValue.has(key))
        .map((metricKey) => ({
          rule: 'metric-without-value' as const,
          severity: 'block' as const,
          field,
          locale,
          message: 'The metric has no value yet',
          metricKey,
        })),
    ],
  )
}
