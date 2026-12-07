import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { faceNumberValidator, monthOfYearValidator } from '../content/milestone'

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
})
export type MilestoneRow = Infer<typeof milestoneRowValidator>

/** Every step draft, in face order (then oldest first within a face). */
export async function listMilestoneRows(
  ctx: QueryCtx,
  limit: number,
): Promise<MilestoneRow[]> {
  const milestones = await ctx.db.query('milestones').take(limit)
  return milestones
    .map(
      ({
        key,
        content,
        startedOn,
        endedOn,
        faceNumber,
        revision,
      }): MilestoneRow => {
        const source =
          content.find(({ locale }) => locale === 'it') ?? content[0]
        return {
          key,
          title: source?.title ?? '',
          startedOn,
          endedOn,
          faceNumber: faceNumber ?? 1,
          revision,
        }
      },
    )
    .sort(
      (first, second) =>
        first.faceNumber - second.faceNumber ||
        first.startedOn.year - second.startedOn.year ||
        first.key.localeCompare(second.key),
    )
}
