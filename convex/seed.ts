import { v } from 'convex/values'

import { internal } from './_generated/api'
import { internalAction, internalMutation } from './_generated/server'
import { publishSeedContentOnce } from './model/content/seedcontent'
import {
  pagesUpdateValidator,
  updatePublishedPages,
} from './model/content/updatepages'
import { readGithubToken } from './model/env'
import { homeUpdateValidator, updatePublishedHome } from './model/home/update'
import { refreshSources } from './model/metrics/refresh'
import { seedMetricsOnce } from './model/metrics/seed'
import { toUnreadKeys } from './model/metrics/targets'
import { publishSeedNoteOnce, SEED_NOTE } from './model/notes/seed'
import {
  SEED_HOME_DOCUMENTS,
  SEED_PAGE_DOCUMENTS,
} from './model/seed/documents'
import {
  markSeedTranslationsReviewed as markReviewed,
  seedReviewOutcomeValidator,
} from './model/seed/markreviewed'

/**
 * Publishes the seed content (`publishSeedContentOnce`). Run with
 * `bunx convex run seed:publishSeedContent`; safe to run again.
 */
export const publishSeedContent = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await publishSeedContentOnce(ctx, Date.now())
    return null
  },
})

/**
 * Creates the metrics listed in the Fonti mockup. Run with
 * `bunx convex run seed:seedMetrics`; it does nothing once any metric exists.
 */
export const seedMetrics = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await seedMetricsOnce(ctx, Date.now())
    return null
  },
})

/**
 * Seeds a deployment: the metrics, a first reading of every automated
 * source, then the content, whose rules refuse a figure no source has read.
 * `bun run dev` runs it, and so does a new deployment
 * (`bunx convex run seed:seedDeployment`). A source that cannot be read stops
 * it, by its key; a second run reads only what is still unread, then
 * publishes.
 */
export const seedDeployment = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await ctx.runMutation(internal.seed.seedMetrics, {})
    // The body of `metrics:refreshDueSources`: an action calls another
    // action only across runtimes.
    await refreshSources(ctx, 'due', readGithubToken(), Date.now())
    const unread = toUnreadKeys(
      await ctx.runQuery(internal.metrics.listRefreshTargets, {}),
    )
    if (unread.length > 0) {
      throw new Error(
        `The seed stops: no reading of ${unread.join(', ')}. Run it again once the source answers.`,
      )
    }
    await ctx.runMutation(internal.seed.publishSeedContent, {})
    return null
  },
})

/**
 * Publishes the seed note (the mockup's published note), its approved
 * translations reviewed. Run with `bunx convex run seed:publishSeedNote`; it
 * does nothing once it is live.
 */
export const publishSeedNote = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const now = Date.now()
    await publishSeedNoteOnce(ctx, now)
    await markReviewed(ctx, [{ collection: 'note', key: SEED_NOTE.key }], now)
    return null
  },
})

/**
 * Brings an already published Home up to date with the seed, without touching
 * what the owner wrote, and fills the translations still blank. Run with
 * `bunx convex run seed:updateSeedHome`; a second run does nothing. With
 * `'{"dryRun": true}'` it writes nothing and lists what it would write.
 */
export const updateSeedHome = internalMutation({
  args: { dryRun: v.optional(v.boolean()) },
  returns: homeUpdateValidator,
  handler: (ctx, { dryRun = false }) =>
    updatePublishedHome(ctx, Date.now(), dryRun),
})

/**
 * The same for the other public pages: the Percorso title on two lines, the
 * slab colours and proofs of the Lavori mockup and the text of the seed note,
 * and the translations still blank in those documents. Run with
 * `bunx convex run seed:updateSeedPages` (`'{"dryRun": true}'` to see first).
 */
export const updateSeedPages = internalMutation({
  args: { dryRun: v.optional(v.boolean()) },
  returns: pagesUpdateValidator,
  handler: (ctx, { dryRun = false }) =>
    updatePublishedPages(ctx, Date.now(), dryRun),
})

/**
 * Marks reviewed the seed's translations still identical to the table the
 * owner approved (`convex/model/seed/review.json`, ADR 0006), on a
 * deployment updated with `updateSeedHome` and `updateSeedPages` (a fresh
 * seed marks its own). Run with
 * `bunx convex run seed:markSeedTranslationsReviewed`; it lists what it left
 * to review.
 */
export const markSeedTranslationsReviewed = internalMutation({
  args: {},
  returns: seedReviewOutcomeValidator,
  handler: (ctx) =>
    markReviewed(
      ctx,
      [...SEED_HOME_DOCUMENTS, ...SEED_PAGE_DOCUMENTS],
      Date.now(),
    ),
})
