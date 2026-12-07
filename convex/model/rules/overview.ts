import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { countReservedTerms } from '../reserved/terms'
import { findRuleSetting, ruleSettingValidator } from './apply'
import {
  alwaysOnRuleKeyValidator,
  configurableRuleKeyValidator,
  RULE_CATALOG,
} from './catalog'
import { readRuleSettings } from './settings'

/** What Regole shows: every check in order, and how many terms are stored. */
export const rulesOverviewValidator = v.object({
  checks: v.array(
    v.union(
      v.object({
        kind: v.literal('configurable'),
        key: configurableRuleKeyValidator,
        ...ruleSettingValidator.fields,
      }),
      v.object({ kind: v.literal('always-on'), key: alwaysOnRuleKeyValidator }),
    ),
  ),
  reservedTermCount: v.number(),
})
type RulesOverview = Infer<typeof rulesOverviewValidator>

export async function readRulesOverview(ctx: QueryCtx): Promise<RulesOverview> {
  const settings = await readRuleSettings(ctx)
  return {
    checks: RULE_CATALOG.map((entry) =>
      entry.kind === 'configurable'
        ? { ...entry, ...findRuleSetting(settings, entry.key) }
        : entry,
    ),
    reservedTermCount: await countReservedTerms(ctx),
  }
}
