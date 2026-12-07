import { type Infer, v } from 'convex/values'

import {
  type ConfigurableRuleKey,
  DEFAULT_SEVERITIES,
  isConfigurableRuleKey,
  type Severity,
  severityValidator,
} from './catalog'

/**
 * How the owner's choices in Regole change findings (pure). A configurable
 * check without a saved choice is on with its default severity.
 */

export const ruleSettingValidator = v.object({
  isEnabled: v.boolean(),
  severity: severityValidator,
})
export type RuleSetting = Infer<typeof ruleSettingValidator>

export type RuleSettings = ReadonlyMap<ConfigurableRuleKey, RuleSetting>

export function findRuleSetting(
  settings: RuleSettings,
  key: ConfigurableRuleKey,
): RuleSetting {
  return (
    settings.get(key) ?? { isEnabled: true, severity: DEFAULT_SEVERITIES[key] }
  )
}

/**
 * Findings as the settings make them: dropped when their check is off, with
 * the chosen severity otherwise. Findings of always-on and structural rules
 * pass unchanged.
 */
export function applyRuleSettings<
  RuleFinding extends { rule: string; severity: Severity },
>(findings: RuleFinding[], settings: RuleSettings): RuleFinding[] {
  return findings.flatMap((finding) => {
    if (!isConfigurableRuleKey(finding.rule)) {
      return [finding]
    }
    const { isEnabled, severity } = findRuleSetting(settings, finding.rule)
    return isEnabled ? [{ ...finding, severity }] : []
  })
}
