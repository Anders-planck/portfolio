import { type Infer, v } from 'convex/values'

import { collectionValidator, toDocumentPath } from '../content/snapshot'

/**
 * What a rollback would do to each document (pure): the owner reads it
 * before confirming, since rollback restores the whole site (ADR 0003).
 */

export const rollbackEffectValidator = v.object({
  collection: collectionValidator,
  key: v.string(),
  effect: v.union(
    /** Goes back to the version it had then. */
    v.literal('restored'),
    /** Was unpublished since, and goes live again. */
    v.literal('republished'),
    /** First published after the target: goes offline. */
    v.literal('unpublished'),
  ),
})
export type RollbackEffect = Infer<typeof rollbackEffectValidator>

/** One live document and the version it shows. */
interface LiveEntry {
  collection: RollbackEffect['collection']
  key: string
  versionId: string
}

/** The documents a rollback changes, from the live site now to the target's. */
export function toRollbackEffects(
  current: readonly LiveEntry[],
  target: readonly LiveEntry[],
): RollbackEffect[] {
  const currentByPath = new Map(
    current.map((entry) => [toDocumentPath(entry), entry]),
  )
  const targetPaths = new Set(target.map((entry) => toDocumentPath(entry)))
  const fromTarget = target.flatMap(
    ({ collection, key, versionId }): RollbackEffect[] => {
      const now = currentByPath.get(toDocumentPath({ collection, key }))
      if (now === undefined) {
        return [{ collection, key, effect: 'republished' }]
      }
      return now.versionId === versionId
        ? []
        : [{ collection, key, effect: 'restored' }]
    },
  )
  const unpublished = current
    .filter((entry) => !targetPaths.has(toDocumentPath(entry)))
    .map(({ collection, key }): RollbackEffect => ({
      collection,
      key,
      effect: 'unpublished',
    }))
  return [...fromTarget, ...unpublished]
}
