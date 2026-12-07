import { type Infer, v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { applyLocaleEdit } from './localeedit'
import { localeValidator } from './locales'
import {
  EMPTY_MILESTONE_CONTENT_FIELDS,
  EMPTY_MILESTONE_FIELDS,
  milestoneContentFieldsValidator,
  milestoneFieldsValidator,
} from './milestone'
import type { SnapshotOf } from './snapshot'

/** A live-save edit to a milestone: its dates and/or one locale's title. */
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

/** Applies a live-save edit to a milestone draft, creating it if needed. */
export async function saveMilestoneDraftEdit(
  ctx: MutationCtx,
  edit: MilestoneDraftEdit,
  savedAt: number,
) {
  const milestone = await findOrCreateMilestone(ctx, edit.key, savedAt)
  const revision = milestone.revision + 1
  await ctx.db.patch(milestone._id, {
    ...edit.fields,
    ...(edit.localeEdit !== undefined && {
      content: applyLocaleEdit(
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
  const { startedOn, endedOn, content } = milestone
  return {
    collection: 'milestone',
    key,
    fields: { startedOn, endedOn },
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
