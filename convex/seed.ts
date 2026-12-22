import { v } from 'convex/values'

import { internalMutation } from './_generated/server'
import { publishSeedProfileOnce } from './model/content/seed'
import {
  pagesUpdateValidator,
  updatePublishedPages,
} from './model/content/updatepages'
import { publishSeedHomeOnce } from './model/home/seed'
import { homeUpdateValidator, updatePublishedHome } from './model/home/update'
import { seedMetricsOnce } from './model/metrics/seed'
import { publishSeedNoteOnce } from './model/notes/seed'
import { updateSeedNoteWith } from './model/notes/updateseed'
import { publishSeedProjectsOnce } from './model/projects/seed'
import { seedGlossaryOnce } from './model/translations/seed'

/**
 * Publishes the seed content: the metrics, the Profile, the nine projects,
 * then Home (its page, scene and milestones) and the translation glossary. Run with `bunx convex run seed:publishSeedContent`;
 * each part does nothing once it has been published, so retries are safe.
 */
export const publishSeedContent = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const now = Date.now()
    // Percorso's stats and bullets reference these metrics.
    await seedMetricsOnce(ctx, now)
    await publishSeedProfileOnce(ctx, now)
    await publishSeedProjectsOnce(ctx, now)
    await publishSeedHomeOnce(ctx, now)
    await seedGlossaryOnce(ctx, now)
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
 * Publishes the seed note (the mockup's published note). Run with
 * `bunx convex run seed:publishSeedNote`; it does nothing once it is live.
 */
export const publishSeedNote = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await publishSeedNoteOnce(ctx, Date.now())
    return null
  },
})

/**
 * Brings an already published Home up to date with the seed, without touching
 * what the owner wrote. Run with `bunx convex run seed:updateSeedHome`; a
 * second run does nothing.
 */
export const updateSeedHome = internalMutation({
  args: {},
  returns: homeUpdateValidator,
  handler: (ctx) => updatePublishedHome(ctx, Date.now()),
})

/**
 * The same for the other public pages: the Percorso title on two lines, the
 * two slab colours of the Lavori mockup and the text of the seed note. Run with
 * `bunx convex run seed:updateSeedPages`.
 */
export const updateSeedPages = internalMutation({
  args: {},
  returns: pagesUpdateValidator,
  handler: async (ctx) => {
    const now = Date.now()
    const pages = await updatePublishedPages(ctx, now)
    return updateSeedNoteWith(ctx, pages, now)
  },
})
