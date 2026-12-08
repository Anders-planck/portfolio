import { defineTable } from 'convex/server'
import { v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { recordActivity } from '../activity/log'
import {
  type RuleSetting,
  type RuleSettings,
  ruleSettingValidator,
} from './apply'
import {
  type ConfigurableRuleKey,
  configurableRuleKeyValidator,
  DEFAULT_SEVERITIES,
} from './catalog'

/** The owner's saved choices for the configurable checks (Regole). */
export const RULE_SETTINGS_TABLES = {
  rules: defineTable({
    key: configurableRuleKeyValidator,
    ...ruleSettingValidator.fields,
    updatedAt: v.number(),
  }).index('by_key', ['key']),
}

/** One row per configurable check at most. */
const MAX_RULE_SETTINGS = Object.keys(DEFAULT_SEVERITIES).length

export async function readRuleSettings(ctx: QueryCtx): Promise<RuleSettings> {
  const rows = await ctx.db.query('rules').take(MAX_RULE_SETTINGS)
  return new Map(
    rows.map(({ key, isEnabled, severity }) => [key, { isEnabled, severity }]),
  )
}

/** Saving the same choice again changes nothing (DATA-06). */
export async function saveRuleSetting(
  ctx: MutationCtx,
  { key, ...setting }: RuleSetting & { key: ConfigurableRuleKey },
  now: number,
) {
  const row = await ctx.db
    .query('rules')
    .withIndex('by_key', (query) => query.eq('key', key))
    .unique()
  if (row === null) {
    await ctx.db.insert('rules', { key, ...setting, updatedAt: now })
  } else {
    await ctx.db.patch(row._id, { ...setting, updatedAt: now })
  }
  await recordActivity(ctx, { kind: 'rule-setting-changed', rule: key }, now)
}
