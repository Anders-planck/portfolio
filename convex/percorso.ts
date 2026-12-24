import { v } from 'convex/values'

import { mutation, query } from './_generated/server'
import { localeValidator } from './model/content/locales'
import { MAX_MILESTONES } from './model/content/milestone'
import { toRenderingLocales } from './model/home/sources'
import { requireOwner } from './model/owner'
import { deleteMilestoneDraft } from './model/percorso/delete'
import {
  PERCORSO_EDITOR_LIMITS,
  percorsoEditorLimitsValidator,
} from './model/percorso/limits'
import { listMilestoneRows, milestoneRowValidator } from './model/percorso/list'
import { readPercorsoView } from './model/percorso/read'
import {
  reviewedMilestoneValidator,
  swapMilestoneFaces,
  swapOutcomeValidator,
} from './model/percorso/swap'
import { percorsoViewValidator } from './model/percorso/view'

/**
 * Percorso (ticket 10): the published Profile and milestones composed into
 * one view the site renders through the immersive engine. Steps save and
 * publish through `content.saveDraft` / `content.publish`.
 */

/** The published Percorso in `locales` (the page locale, then its fallbacks). */
export const getPublished = query({
  args: { locales: v.array(localeValidator) },
  returns: percorsoViewValidator,
  handler: (ctx, { locales }) =>
    readPercorsoView(ctx, toRenderingLocales(locales)),
})

/** The CMS list of steps: every milestone draft, in face order. */
export const listMilestones = query({
  args: {},
  returns: v.array(milestoneRowValidator),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return listMilestoneRows(ctx, MAX_MILESTONES)
  },
})

/** What the CMS editors of Percorso let the owner write (owner only). */
export const getEditorLimits = query({
  args: {},
  returns: percorsoEditorLimitsValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return PERCORSO_EDITOR_LIMITS
  },
})

/**
 * "Sposta su/giù" in the CMS: the two steps swap the face numbers they hold,
 * atomically and at the revisions the owner saw (a draft saved since returns
 * `stale`). The new revisions come back, so both can be published as a pair.
 */
export const swapFaces = mutation({
  args: {
    first: reviewedMilestoneValidator,
    second: reviewedMilestoneValidator,
  },
  returns: swapOutcomeValidator,
  handler: async (ctx, { first, second }) => {
    await requireOwner(ctx)
    return swapMilestoneFaces(ctx, first, second, Date.now())
  },
})

/** Moves a step to the Cestino; a live one leaves Percorso with the next publish. */
export const deleteMilestone = mutation({
  args: { key: v.string() },
  returns: v.union(
    v.object({ kind: v.literal('deleted') }),
    v.object({ kind: v.literal('not-found') }),
  ),
  handler: async (ctx, { key }) => {
    await requireOwner(ctx)
    return deleteMilestoneDraft(ctx, key, Date.now())
  },
})
