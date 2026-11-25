import { type Infer, v } from 'convex/values'

/**
 * The publish checks the owner sees in Regole (mockup `cms-regole`), in its
 * order. Configurable ones can be turned off or change severity; the
 * always-on ones (numbers from metrics, reserved terms, alt text: ADR 0004,
 * ADR 0009, resolution 18) never can, so the CMS shows them as text. Each
 * configurable check is one rule whose findings carry its key as `rule`.
 * Structural checks (note slugs, directives, missing media) are not here:
 * they keep a document renderable and always block.
 */

export const severityValidator = v.union(v.literal('block'), v.literal('warn'))
export type Severity = Infer<typeof severityValidator>

export const configurableRuleKeyValidator = v.union(
  v.literal('placeholder'),
  v.literal('project-ai-section'),
  v.literal('translation-coverage'),
  v.literal('image-weight'),
  v.literal('unreviewed-ai'),
)
export type ConfigurableRuleKey = Infer<typeof configurableRuleKeyValidator>

export const alwaysOnRuleKeyValidator = v.union(
  v.literal('metric-numbers'),
  v.literal('reserved-terms'),
  v.literal('alt-text'),
)
export type AlwaysOnRuleKey = Infer<typeof alwaysOnRuleKeyValidator>

/** What each configurable check does until the owner changes it. */
export const DEFAULT_SEVERITIES: Readonly<
  Record<ConfigurableRuleKey, Severity>
> = {
  placeholder: 'block',
  'project-ai-section': 'block',
  'translation-coverage': 'warn',
  'image-weight': 'warn',
  'unreviewed-ai': 'block',
}

export type CatalogEntry =
  | { kind: 'configurable'; key: ConfigurableRuleKey }
  | { kind: 'always-on'; key: AlwaysOnRuleKey }

export const RULE_CATALOG: readonly CatalogEntry[] = [
  { kind: 'always-on', key: 'metric-numbers' },
  { kind: 'configurable', key: 'placeholder' },
  { kind: 'always-on', key: 'reserved-terms' },
  { kind: 'configurable', key: 'project-ai-section' },
  { kind: 'always-on', key: 'alt-text' },
  { kind: 'configurable', key: 'translation-coverage' },
  { kind: 'configurable', key: 'image-weight' },
  { kind: 'configurable', key: 'unreviewed-ai' },
]

export function isConfigurableRuleKey(
  rule: string,
): rule is ConfigurableRuleKey {
  return Object.hasOwn(DEFAULT_SEVERITIES, rule)
}
