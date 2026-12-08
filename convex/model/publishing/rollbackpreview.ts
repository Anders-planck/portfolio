import { type Infer, v } from 'convex/values'

import type { Id } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'
import { readAllPointers } from '../content/pointers'
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { readVersions } from '../content/versions'
import { rollbackEffectValidator, toRollbackEffects } from './rollbackeffects'
import { toDocumentTitle } from './title'

/**
 * What rolling back to a release would do, for the owner to read before
 * confirming (ADR 0003): each document it restores, brings back or takes
 * offline. Rollback never re-runs the rules; Pubblica lists the live
 * violations once it is done.
 */
export const rollbackPreviewValidator = v.union(
  v.object({ kind: v.literal('not-rollbackable') }),
  v.object({
    kind: v.literal('effects'),
    effects: v.array(rollbackEffectValidator.extend({ title: v.string() })),
  }),
)
export type RollbackPreview = Infer<typeof rollbackPreviewValidator>

export async function readRollbackPreview(
  ctx: QueryCtx,
  releaseId: Id<'releases'>,
): Promise<RollbackPreview> {
  const target = await ctx.db.get(releaseId)
  if (target?.status !== 'published') {
    return { kind: 'not-rollbackable' }
  }
  const pointers = await readAllPointers(ctx)
  const current = await readVersions(
    ctx,
    pointers.map((pointer) => pointer.versionId),
  )
  const then = await readVersions(ctx, target.liveVersionIds)
  const titles = new Map(
    [...current, ...then].map(({ collection, key, snapshot }) => [
      `${collection}/${key}`,
      toDocumentTitle(toSnapshotFromStored(snapshot)),
    ]),
  )
  const effects = toRollbackEffects(
    current.map(({ _id, collection, key }) => ({
      collection,
      key,
      versionId: _id,
    })),
    then.map(({ _id, collection, key }) => ({
      collection,
      key,
      versionId: _id,
    })),
  )
  return {
    kind: 'effects',
    effects: effects.map((effect) => ({
      ...effect,
      title: titles.get(`${effect.collection}/${effect.key}`) ?? effect.key,
    })),
  }
}
