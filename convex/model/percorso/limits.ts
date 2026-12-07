import { v } from 'convex/values'

import { MAX_MILESTONES, MILESTONE_LIMITS } from '../content/milestone'
import { MAX_PROFILE_STATS } from '../content/profile'

/**
 * What the CMS editors of Percorso let the owner write: the ranges and sizes
 * saving checks, handed over so the inputs and the server use one rule.
 */
export const percorsoEditorLimitsValidator = v.object({
  year: v.object({ min: v.number(), max: v.number() }),
  bullets: v.number(),
  tags: v.number(),
  noteLength: v.number(),
  itemLength: v.number(),
  maxMilestones: v.number(),
  maxStats: v.number(),
})

export const PERCORSO_EDITOR_LIMITS = {
  year: MILESTONE_LIMITS.year,
  bullets: MILESTONE_LIMITS.bullets,
  tags: MILESTONE_LIMITS.tags,
  noteLength: MILESTONE_LIMITS.noteLength,
  itemLength: MILESTONE_LIMITS.itemLength,
  maxMilestones: MAX_MILESTONES,
  maxStats: MAX_PROFILE_STATS,
}
