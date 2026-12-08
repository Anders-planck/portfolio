import { type Infer, v } from 'convex/values'

import type { Doc } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { appearanceValidator } from '../appearance'
import { findAppearanceProblems } from '../appearanceproblems'
import { EMPTY_APPEARANCE_FIELDS } from './appearancecollection'
import type { SnapshotOf } from './snapshot'

/** The most characters a font name holds in a draft; the rule is stricter. */
const MAX_DRAFT_FONT_LENGTH = 120

/**
 * A live-save edit to the appearance: the theme and/or the motion params,
 * each replaced whole (they are small, and the CMS edits one at a time).
 */
export const appearanceDraftEditValidator = v.object({
  collection: v.literal('appearance'),
  key: v.string(),
  fields: v.optional(appearanceValidator.partial()),
})
export type AppearanceDraftEdit = Infer<typeof appearanceDraftEditValidator>

/** Whether params keep what saving checks: numbers in range, fonts not huge. */
function isSavable(appearance: Doc<'appearance'>): boolean {
  const { fonts } = appearance.theme
  return (
    !findAppearanceProblems(appearance).some(
      (problem) => problem.kind === 'out-of-range',
    ) &&
    [fonts.body, fonts.heading, fonts.code].every(
      (font) => font.length <= MAX_DRAFT_FONT_LENGTH,
    )
  )
}

/**
 * Applies a live-save edit to the appearance draft, creating it if needed.
 * A number out of its range is a bug or a forged call (the CMS controls keep
 * them in range) and throws; a font that is not a valid name is saved and
 * the publish rule blocks it, so the owner sees it as a finding.
 */
export async function saveAppearanceDraftEdit(
  ctx: MutationCtx,
  edit: AppearanceDraftEdit,
  savedAt: number,
) {
  const appearance = await findOrCreateAppearance(ctx, edit.key, savedAt)
  if (!isSavable({ ...appearance, ...edit.fields })) {
    throw new Error('Appearance settings out of their limits')
  }
  const revision = appearance.revision + 1
  await ctx.db.patch(appearance._id, {
    ...edit.fields,
    revision,
    updatedAt: savedAt,
  })
  return { revision }
}

/** The draft row of the appearance (its revision and save time), or null. */
export function findAppearanceDraft(ctx: QueryCtx, key: string) {
  return ctx.db
    .query('appearance')
    .withIndex('by_key', (query) => query.eq('key', key))
    .unique()
}

export async function readAppearanceDraftSnapshot(
  ctx: QueryCtx,
  key: string,
): Promise<SnapshotOf<'appearance'> | null> {
  const draft = await findAppearanceDraft(ctx, key)
  return draft === null
    ? null
    : {
        collection: 'appearance',
        key: draft.key,
        fields: { theme: draft.theme, motion: draft.motion },
        content: [],
      }
}

async function findOrCreateAppearance(
  ctx: MutationCtx,
  key: string,
  savedAt: number,
) {
  const existing = await findAppearanceDraft(ctx, key)
  if (existing !== null) {
    return existing
  }
  const appearance = {
    key,
    ...EMPTY_APPEARANCE_FIELDS,
    revision: 0,
    updatedAt: savedAt,
  }
  const appearanceId = await ctx.db.insert('appearance', appearance)
  return { _id: appearanceId, _creationTime: savedAt, ...appearance }
}
