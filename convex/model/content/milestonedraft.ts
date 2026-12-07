import { type Infer, v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { applyLocaleEdit } from './localeedit'
import { localeValidator } from './locales'
import {
  areMilestoneContentInLimits,
  areMilestoneFieldsInLimits,
  EMPTY_MILESTONE_CONTENT_FIELDS,
  EMPTY_MILESTONE_FIELDS,
  isMilestoneKey,
  MAX_MILESTONES,
  milestoneContentFieldsValidator,
  milestoneFieldsValidator,
  type StoredMilestoneContentFields,
} from './milestone'
import type { SnapshotOf } from './snapshot'

/** A live-save edit to a milestone: its dates and face and/or one locale's copy. */
export const milestoneDraftEditValidator = v.object({
  collection: v.literal('milestone'),
  key: v.string(),
  fields: v.optional(milestoneFieldsValidator.partial()),
  localeEdit: v.optional(
    v.object({
      locale: localeValidator,
      content: milestoneContentFieldsValidator.partial(),
    }),
  ),
})
export type MilestoneDraftEdit = Infer<typeof milestoneDraftEditValidator>

/**
 * Applies a live-save edit to a milestone draft, creating it if needed. A
 * save the CMS could not have sent (a key that is no anchor, dates out of
 * order, more bullets than the page holds) is a bug or a forged call: it
 * throws and nothing is saved.
 */
export async function saveMilestoneDraftEdit(
  ctx: MutationCtx,
  edit: MilestoneDraftEdit,
  savedAt: number,
) {
  if (
    !isMilestoneKey(edit.key) ||
    !areMilestoneFieldsInLimits(edit.fields ?? {}) ||
    !areMilestoneContentInLimits(edit.localeEdit?.content ?? {})
  ) {
    throw new Error('Milestone out of its limits')
  }
  const milestone = await findOrCreateMilestone(ctx, edit.key, savedAt)
  const revision = milestone.revision + 1
  await ctx.db.patch(milestone._id, {
    ...edit.fields,
    ...(edit.localeEdit !== undefined && {
      content: applyLocaleEdit<StoredMilestoneContentFields>(
        milestone.content,
        edit.localeEdit,
        EMPTY_MILESTONE_CONTENT_FIELDS,
      ),
    }),
    revision,
    updatedAt: savedAt,
  })
  return { revision }
}

/** The draft row of a milestone (its revision and save time), or null. */
export function findMilestoneDraft(ctx: QueryCtx, key: string) {
  return ctx.db
    .query('milestones')
    .withIndex('by_key', (query) => query.eq('key', key))
    .unique()
}

export async function readMilestoneDraftSnapshot(
  ctx: QueryCtx,
  key: string,
): Promise<SnapshotOf<'milestone'> | null> {
  const milestone = await findMilestoneDraft(ctx, key)
  if (milestone === null) {
    return null
  }
  const { startedOn, endedOn, faceNumber, content } = milestone
  return {
    collection: 'milestone',
    key,
    fields: {
      startedOn,
      endedOn,
      ...(faceNumber === undefined ? {} : { faceNumber }),
    },
    content,
  }
}

async function findOrCreateMilestone(
  ctx: MutationCtx,
  key: string,
  savedAt: number,
) {
  const existing = await findMilestoneDraft(ctx, key)
  if (existing !== null) {
    return existing
  }
  const count = (await ctx.db.query('milestones').take(MAX_MILESTONES)).length
  if (count >= MAX_MILESTONES) {
    throw new Error('The career path holds no more steps')
  }
  const milestone = {
    key,
    ...EMPTY_MILESTONE_FIELDS,
    content: [],
    revision: 0,
    updatedAt: savedAt,
  }
  const milestoneId = await ctx.db.insert('milestones', milestone)
  return { _id: milestoneId, ...milestone }
}
