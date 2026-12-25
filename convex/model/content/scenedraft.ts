import { type Infer, v } from 'convex/values'

import type { Doc } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { applyLocaleEdit } from './localeedit'
import { localeValidator } from './locales'
import {
  areSceneFieldsInLimits,
  areSceneLabelsInLimits,
  EMPTY_SCENE_CONTENT_FIELDS,
  EMPTY_SCENE_FIELDS,
  sceneContentFieldsValidator,
  sceneFieldsValidator,
} from './scene'
import type { SnapshotOf } from './snapshot'

/** A live-save edit to a scene: some shared fields and/or one locale's labels. */
export const sceneDraftEditValidator = v.object({
  collection: v.literal('scene'),
  key: v.string(),
  fields: v.optional(sceneFieldsValidator.partial()),
  localeEdit: v.optional(
    v.object({
      locale: localeValidator,
      content: sceneContentFieldsValidator.partial(),
    }),
  ),
})
export type SceneDraftEdit = Infer<typeof sceneDraftEditValidator>

/** Applies a live-save edit to a scene draft, creating it if needed. */
export async function saveSceneDraftEdit(
  ctx: MutationCtx,
  edit: SceneDraftEdit,
  savedAt: number,
) {
  // The CMS controls keep every value in range, so a value out of range is
  // a bug or a forged call: it throws instead of saving.
  if (
    !areSceneFieldsInLimits(edit.fields ?? {}) ||
    !areSceneLabelsInLimits(edit.localeEdit?.content ?? {})
  ) {
    throw new Error('Scene settings out of their limits')
  }
  const scene = await findOrCreateScene(ctx, edit.key, savedAt)
  const revision = scene.revision + 1
  await ctx.db.patch(scene._id, {
    ...edit.fields,
    ...(edit.localeEdit !== undefined && {
      content: applyLocaleEdit(
        scene.content,
        edit.localeEdit,
        EMPTY_SCENE_CONTENT_FIELDS,
      ),
    }),
    revision,
    updatedAt: savedAt,
  })
  return { revision }
}

/** The draft row of a scene (its revision and save time), or null. */
export function findSceneDraft(ctx: QueryCtx, key: string) {
  return ctx.db
    .query('scenes')
    .withIndex('by_key', (query) => query.eq('key', key))
    .unique()
}

export async function readSceneDraftSnapshot(
  ctx: QueryCtx,
  key: string,
): Promise<SnapshotOf<'scene'> | null> {
  const scene = await findSceneDraft(ctx, key)
  return scene === null ? null : toSnapshotFromSceneRow(scene)
}

function toSnapshotFromSceneRow(scene: Doc<'scenes'>): SnapshotOf<'scene'> {
  const { faces, size, perspective, tiltDeg, chapterMotion, drag } = scene
  return {
    collection: 'scene',
    key: scene.key,
    fields: {
      faces,
      size,
      perspective,
      tiltDeg,
      chapterMotion,
      drag,
      pointerFollow: scene.pointerFollow,
    },
    content: scene.content,
  }
}

async function findOrCreateScene(
  ctx: MutationCtx,
  key: string,
  savedAt: number,
) {
  const existing = await findSceneDraft(ctx, key)
  if (existing !== null) {
    return existing
  }
  const scene = {
    key,
    ...EMPTY_SCENE_FIELDS,
    content: [],
    revision: 0,
    updatedAt: savedAt,
  }
  const sceneId = await ctx.db.insert('scenes', scene)
  return { _id: sceneId, ...scene }
}
