import { v } from 'convex/values'

import { internalQuery, mutation, query } from './_generated/server'
import { readTitledLiveViolations } from './model/content/liveviolations'
import { localeValidator } from './model/content/locales'
import { documentFindingValidator } from './model/content/rules'
import { requireOwner } from './model/owner'
import { findFieldsWithReservedTerms } from './model/reserved/matcher'
import {
  addReservedTerm,
  readReservedTermMatcher,
  removeReservedTerm,
  termAddOutcomeValidator,
  termRemoveOutcomeValidator,
} from './model/reserved/terms'
import { ruleSettingValidator } from './model/rules/apply'
import { configurableRuleKeyValidator } from './model/rules/catalog'
import {
  readRulesOverview,
  rulesOverviewValidator,
} from './model/rules/overview'
import { saveRuleSetting } from './model/rules/settings'

/**
 * Regole (README in `model/reserved/`, rule catalog in `model/rules/`): the
 * owner's checks and reserved terms. Every CMS function starts with the
 * owner check (ADR 0005); none returns a reserved term or its hash.
 */

export const getRulesOverview = query({
  args: {},
  returns: rulesOverviewValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readRulesOverview(ctx)
  },
})

/** Only configurable checks have a key here: always-on ones cannot change. */
export const chooseRuleSetting = mutation({
  args: { key: configurableRuleKeyValidator, ...ruleSettingValidator.fields },
  returns: v.null(),
  handler: async (ctx, setting) => {
    await requireOwner(ctx)
    await saveRuleSetting(ctx, setting, Date.now())
    return null
  },
})

export const addTerm = mutation({
  args: { term: v.string() },
  returns: termAddOutcomeValidator,
  handler: async (ctx, { term }) => {
    await requireOwner(ctx)
    return addReservedTerm(ctx, term, Date.now())
  },
})

/** Removing takes the term again: the stored hashes cannot be listed. */
export const removeTerm = mutation({
  args: { term: v.string() },
  returns: termRemoveOutcomeValidator,
  handler: async (ctx, { term }) => {
    await requireOwner(ctx)
    return removeReservedTerm(ctx, term, Date.now())
  },
})

/** Panoramica: live content that fails a rule now (ADR 0003). */
export const listLiveViolations = query({
  args: {},
  returns: v.array(
    v.object({ ...documentFindingValidator.fields, title: v.string() }),
  ),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readTitledLiveViolations(ctx)
  },
})

const fieldPlaceValidator = v.object({
  field: v.string(),
  locale: v.union(localeValidator, v.null()),
})

/**
 * For the AI assistant (ticket 14) before it stores an output: which of
 * these texts hold a reserved term, by field and locale, never which term.
 */
export const findReservedTermFields = internalQuery({
  args: {
    texts: v.array(fieldPlaceValidator.extend({ text: v.string() })),
  },
  returns: v.array(fieldPlaceValidator),
  handler: async (ctx, { texts }) =>
    findFieldsWithReservedTerms(await readReservedTermMatcher(ctx), texts),
})
