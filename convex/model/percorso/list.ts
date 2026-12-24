import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import {
  faceNumberValidator,
  monthOfYearValidator,
  toMilestoneFields,
} from '../content/milestone'
import { findPublishedPointer } from '../content/pointers'

/** One row of the CMS list of steps. */
export const milestoneRowValidator = v.object({
  key: v.string(),
  /** The Italian title, else the first translation's; '' when untitled. */
  title: v.string(),
  startedOn: monthOfYearValidator,
  endedOn: v.union(monthOfYearValidator, v.null()),
  faceNumber: faceNumberValidator,
  /** The draft's revision: what a swap or a publish checks against. */
  revision: v.number(),
  /** On Percorso now: deleting it takes it off with the next publish. */
  isLive: v.boolean(),
})
export type MilestoneRow = Infer<typeof milestoneRowValidator>

/** Every step draft, in face order (then oldest first within a face). */
export async function listMilestoneRows(
  ctx: QueryCtx,
  limit: number,
): Promise<MilestoneRow[]> {
  const milestones = await ctx.db.query('milestones').take(limit)
  const rows = await Promise.all(
    milestones.map(async (milestone): Promise<MilestoneRow> => {
      const { key, content } = milestone
      const source = content.find(({ locale }) => locale === 'it') ?? content[0]
      const pointer = await findPublishedPointer(ctx, {
        collection: 'milestone',
        key,
      })
      return {
        key,
        title: source?.title ?? '',
        ...toMilestoneFields(milestone),
        revision: milestone.revision,
        isLive: pointer !== null,
      }
    }),
  )
  return rows.sort(
    (first, second) =>
      first.faceNumber - second.faceNumber ||
      first.startedOn.year - second.startedOn.year ||
      first.key.localeCompare(second.key),
  )
}
