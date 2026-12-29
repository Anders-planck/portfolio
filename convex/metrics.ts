import { v } from 'convex/values'

import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from './_generated/server'
import { readGithubToken, readTestSignInSecret } from './model/env'
import {
  attemptValidator,
  sourceReadingValidator,
} from './model/metrics/attempts'
import {
  addManualCount,
  addMetric,
  createOutcomeValidator,
  manualCountOutcomeValidator,
} from './model/metrics/definitions'
import { largeNumberStyleValidator } from './model/metrics/format'
import {
  readSourcesOverview,
  sourcesOverviewValidator,
} from './model/metrics/overview'
import { recordReading, saveLargeNumberStyle } from './model/metrics/readings'
import { refreshSources } from './model/metrics/refresh'
import { metricDefinitionValidator } from './model/metrics/tables'
import {
  listAutomatedMetrics,
  refreshTargetValidator,
} from './model/metrics/targets'
import { fillUnitsFromSeed } from './model/metrics/units'
import { requireOwner, requireOwnerInAction } from './model/owner'

/**
 * Metrics (ADR 0004). The CMS functions (Fonti) start with the owner check
 * (ADR 0005); the refresh also runs from the cron.
 */

/** Fonti: every metric with its last verified figure, date and status. */
export const getSourcesOverview = query({
  args: {},
  returns: sourcesOverviewValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readSourcesOverview(ctx, readGithubToken() !== null, Date.now())
  },
})

/** Fonti "Nuova fonte". Repeating the same definition is not an error. */
export const createMetric = mutation({
  args: metricDefinitionValidator,
  returns: createOutcomeValidator,
  handler: async (ctx, definition) => {
    await requireOwner(ctx)
    return addMetric(ctx, definition, Date.now())
  },
})

/** Records a manual count with its evidence; `countedAt` is the day of the count. */
export const recordManualCount = mutation({
  args: {
    key: v.string(),
    value: v.number(),
    countedAt: v.number(),
    evidence: v.string(),
  },
  returns: manualCountOutcomeValidator,
  handler: async (ctx, count) => {
    await requireOwner(ctx)
    return addManualCount(ctx, count, Date.now())
  },
})

/** Fonti "Arrotondamenti": exact figures, or «10k+» above ten thousand. */
export const chooseLargeNumberStyle = mutation({
  args: { largeNumberStyle: largeNumberStyleValidator },
  returns: v.null(),
  handler: async (ctx, { largeNumberStyle }) => {
    await requireOwner(ctx)
    await saveLargeNumberStyle(ctx, largeNumberStyle)
    return null
  },
})

/** Fonti "Aggiorna ora": reads every automated source now. */
export const refreshNow = action({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await requireOwnerInAction(ctx)
    await refreshSources(ctx, 'all', readGithubToken(), Date.now())
    return null
  },
})

/** The daily cron: reads the sources whose cadence makes them due. */
export const refreshDueSources = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    // A test backend never goes to the network (`e2e:seedTestDeployment`):
    // its readings are the mockups', and the cron would overwrite them.
    if (readTestSignInSecret() !== null) {
      return null
    }
    await refreshSources(ctx, 'due', readGithubToken(), Date.now())
    return null
  },
})

export const listRefreshTargets = internalQuery({
  args: {},
  returns: v.array(refreshTargetValidator),
  handler: (ctx) => listAutomatedMetrics(ctx),
})

export const recordSourceReading = internalMutation({
  args: {
    metricId: v.id('metrics'),
    attemptedAt: attemptValidator.fields.attemptedAt,
    reading: sourceReadingValidator,
  },
  returns: v.null(),
  handler: async (ctx, { metricId, attemptedAt, reading }) => {
    await recordReading(ctx, metricId, attemptedAt, reading)
    return null
  },
})

/**
 * Fills the unit of definitions saved before it existed, from the seed's
 * units: `bunx convex run metrics:fillMissingUnits`. Safe to run again.
 */
export const fillMissingUnits = internalMutation({
  args: {},
  returns: v.object({ filled: v.number(), unknownKeys: v.array(v.string()) }),
  handler: (ctx) => fillUnitsFromSeed(ctx),
})
